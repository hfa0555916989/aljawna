'use server';

import { redirect } from 'next/navigation';
import { query } from '../db';
import { normalizeSaudiPhone } from '../phone';
import { DUMMY_HASH, hashPassword, verifyPassword } from './password';
import { clientIp, createSession, destroySession } from './session';
import { lockedSeconds, recordAttempt, registrationsBlocked } from './throttle';
import { verifyTurnstile } from './turnstile';
import { validateFullName, validatePassword, validatePhone, type FieldErrors } from './validation';

export type FormState = { errors: FieldErrors; values?: Record<string, string> };

const text = (data: FormData, key: string) => String(data.get(key) ?? '');
const turnstileToken = (data: FormData) => text(data, 'cf-turnstile-response');

type UserRow = { id: string; password: string; role: string; is_active: boolean; session_epoch: number; phone: string };

export async function loginAction(_: FormState, data: FormData): Promise<FormState> {
  const ip = await clientIp();
  const phoneInput = text(data, 'phone');
  const password = text(data, 'password');
  const phone = normalizeSaudiPhone(phoneInput);
  const identifier = phone ?? phoneInput.trim().slice(0, 32);
  const values = { phone: phoneInput };

  const locked = await lockedSeconds(identifier, ip);

  if (locked > 0) {
    return { values, errors: { phone: `أُوقف الدخول مؤقتًا بسبب محاولات فاشلة متكررة. حاول مرة أخرى بعد ${Math.ceil(locked / 60)} دقيقة.` } };
  }

  if (!(await verifyTurnstile(turnstileToken(data), ip))) {
    return { values, errors: { turnstile: 'تعذّر التحقق من أنك لست روبوتًا. حاول مرة أخرى.' } };
  }

  const [user] = phone === null ? [] : await query<UserRow>('select id, password, role, is_active, session_epoch, phone from users where phone = $1', [phone]);
  const passwordOk = await verifyPassword(password, user?.password ?? DUMMY_HASH);

  if (!user || !passwordOk) {
    await recordAttempt(identifier, ip, false);

    return { values, errors: { phone: 'بيانات الدخول غير صحيحة' } };
  }

  if (!user.is_active) {
    await recordAttempt(identifier, ip, false);

    return { values, errors: { phone: 'حسابك معطَّل. تواصل مع إدارة المبادرة.' } };
  }

  // المشرفون والمدير يدخلون من لوحة الإدارة (تحقق بخطوتين إلزامي) ولم تُنقل بعد.
  if (user.role !== 'user') {
    return { values, errors: { phone: 'حسابات الإدارة والمشرفين تدخل من بوابة الإدارة: /staff-login' } };
  }

  await recordAttempt(user.phone, ip, true);
  await query(`update users set last_login_ip = $1, last_login_at = (now() at time zone 'Asia/Riyadh') where id = $2`, [ip, user.id]);
  await createSession(Number(user.id), user.session_epoch);

  redirect('/dashboard');
}

export async function registerAction(_: FormState, data: FormData): Promise<FormState> {
  const ip = await clientIp();
  const fullName = text(data, 'full_name');
  const phoneInput = text(data, 'phone');
  const confirmation = text(data, 'phone_confirmation');
  const password = text(data, 'password');
  const values = { full_name: fullName, phone: phoneInput, phone_confirmation: confirmation };

  const wait = await registrationsBlocked(ip);

  if (wait > 0) {
    return { values, errors: { form: `تجاوزت عدد محاولات التسجيل المسموح به من هذا الجهاز. حاول مرة أخرى بعد ${Math.ceil(wait / 60)} دقيقة.` } };
  }

  // حقل مصيدة: الروبوتات تملؤه والمستخدم لا يراه.
  if (text(data, 'website') !== '') {
    return { values, errors: { form: 'تعذّر إكمال التسجيل.' } };
  }

  const errors: FieldErrors = {};
  const nameError = validateFullName(fullName);
  const phoneError = validatePhone(phoneInput);

  if (nameError) errors.full_name = nameError;
  if (phoneError) errors.phone = phoneError;

  if (!phoneError) {
    const normalizedConfirmation = normalizeSaudiPhone(confirmation);

    if (normalizedConfirmation !== normalizeSaudiPhone(phoneInput)) {
      errors.phone_confirmation = 'رقم الجوال وتأكيده غير متطابقين.';
    }
  }

  const passwordError = validatePassword(password, phoneInput);

  if (passwordError) errors.password = passwordError;
  else if (password !== text(data, 'password_confirmation')) errors.password = 'تأكيد كلمة المرور غير مطابق.';

  if (Object.keys(errors).length > 0) {
    return { values, errors };
  }

  if (!(await verifyTurnstile(turnstileToken(data), ip))) {
    return { values, errors: { turnstile: 'تعذّر التحقق من أنك لست روبوتًا. حاول مرة أخرى.' } };
  }

  const phone = normalizeSaudiPhone(phoneInput) as string;

  const inserted = await query<{ id: string; session_epoch: number }>(
    `insert into users (full_name, phone, password, role, is_active, show_contact, registered_ip, last_login_ip, last_login_at, session_epoch, created_at, updated_at)
     values ($1, $2, $3, 'user', true, false, $4, $4, (now() at time zone 'Asia/Riyadh'), 0, (now() at time zone 'Asia/Riyadh'), (now() at time zone 'Asia/Riyadh'))
     on conflict (phone) do nothing returning id, session_epoch`,
    [fullName.trim().replace(/\s+/gu, ' '), phone, await hashPassword(password), ip],
  );

  if (inserted.length === 0) {
    return { values, errors: { phone: 'هذا الرقم مسجّل مسبقًا، سجّل دخولك أو استعد كلمة المرور' } };
  }

  await createSession(Number(inserted[0].id), inserted[0].session_epoch);

  redirect('/dashboard');
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect('/');
}
