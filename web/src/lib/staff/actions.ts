'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { audit } from '../audit';
import { DUMMY_HASH, hashPassword, verifyPassword } from '../auth/password';
import { clientIp, createSession, destroySession } from '../auth/session';
import { lockedSeconds, recordAttempt } from '../auth/throttle';
import { verifyTurnstile } from '../auth/turnstile';
import type { FormState } from '../auth/actions';
import { containsIban, isValidAccountNumber, isValidSaudiIban, normalizeAccountNumber, normalizeIban } from '../bank';
import { NOW_RIYADH, query, transaction } from '../db';
import { normalizeSaudiPhone } from '../phone';
import { requireAdmin } from './auth';

const text = (d: FormData, k: string) => String(d.get(k) ?? '').trim();

export async function staffLoginAction(_: FormState, data: FormData): Promise<FormState> {
  const ip = await clientIp();
  const phoneInput = text(data, 'phone');
  const phone = normalizeSaudiPhone(phoneInput);
  const identifier = phone ?? phoneInput.slice(0, 32);
  const values = { phone: phoneInput };

  const locked = await lockedSeconds(identifier, ip);

  if (locked > 0) {
    return { values, errors: { phone: `أُوقف الدخول مؤقتًا بسبب محاولات فاشلة متكررة. حاول بعد ${Math.ceil(locked / 60)} دقيقة.` } };
  }

  if (!(await verifyTurnstile(text(data, 'cf-turnstile-response'), ip))) {
    return { values, errors: { turnstile: 'تعذّر التحقق من أنك لست روبوتًا. حاول مرة أخرى.' } };
  }

  const [user] = phone === null ? [] : await query<{ id: string; password: string; role: string; is_active: boolean; session_epoch: number; phone: string }>(
    'select id, password, role, is_active, session_epoch, phone from users where phone = $1', [phone]);
  const ok = await verifyPassword(String(data.get('password') ?? ''), user?.password ?? DUMMY_HASH);

  // رسالة موحّدة لكل الحالات (لا نكشف وجود الحساب أو دوره).
  if (!user || !ok || !user.is_active || user.role !== 'admin') {
    await recordAttempt(identifier, ip, false);

    return { values, errors: { phone: 'بيانات الدخول غير صحيحة' } };
  }

  await recordAttempt(user.phone, ip, true);
  await query(`update users set last_login_ip = $1, last_login_at = ${NOW_RIYADH} where id = $2`, [ip, user.id]);
  await createSession(Number(user.id), user.session_epoch);

  redirect('/admin');
}

export type BeneficiaryFormState = { errors: Record<string, string>; values?: Record<string, string>; confirmBank?: string[] };

const FIELDS = ['display_name', 'account_holder', 'bank_name', 'account_number', 'iban', 'target_amount', 'target_deadline', 'recommended_deadline', 'wedding_date'] as const;
const BANK_FIELDS = ['account_holder', 'bank_name', 'account_number', 'iban'] as const;
const LABELS: Record<string, string> = { account_holder: 'اسم صاحب الحساب', bank_name: 'البنك', account_number: 'رقم الحساب', iban: 'الآيبان' };
const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const todayRiyadh = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(new Date());

function validate(d: FormData, rejectPast: boolean, currentId?: string): { errors: Record<string, string>; clean: Record<string, string> } {
  const clean: Record<string, string> = {};
  const errors: Record<string, string> = {};

  for (const f of FIELDS) clean[f] = text(d, f);

  for (const f of ['display_name', 'account_holder', 'bank_name'] as const) {
    if (!clean[f]) errors[f] = 'هذا الحقل مطلوب.';
    else if (clean[f].length > 255) errors[f] = 'الحد الأقصى 255 حرفًا.';
    else if (containsIban(clean[f])) errors[f] = 'لا تكتب رقم الآيبان داخل هذا الحقل.';
  }

  clean.account_number = normalizeAccountNumber(clean.account_number);
  clean.iban = normalizeIban(clean.iban);

  if (!isValidAccountNumber(clean.account_number)) errors.account_number = 'رقم الحساب أرقام فقط (حتى 30 رقمًا).';
  if (!isValidSaudiIban(clean.iban)) errors.iban = 'الآيبان غير صحيح (SA ثم 22 رقمًا، ويُتحقق من رقم المراجعة).';

  if (!/^\d{1,10}(\.\d{1,2})?$/.test(clean.target_amount) || Number(clean.target_amount) < 1) errors.target_amount = 'أدخل مبلغًا صحيحًا لا يقل عن 1.';

  const today = todayRiyadh();

  for (const f of ['target_deadline', 'recommended_deadline', 'wedding_date']) {
    if (!isDate(clean[f])) errors[f] = 'أدخل تاريخًا صحيحًا.';
    else if (rejectPast && clean[f] < today) errors[f] = 'لا يُقبل تاريخ ماضٍ.';
  }

  if (!errors.recommended_deadline && !errors.target_deadline && clean.recommended_deadline < clean.target_deadline) errors.recommended_deadline = 'الموعد المستحسن لا يسبق الموعد المستهدف.';
  if (!errors.wedding_date && !errors.recommended_deadline && clean.wedding_date < clean.recommended_deadline) errors.wedding_date = 'موعد الزواج لا يسبق الموعد المستحسن.';

  void currentId;

  return { errors, clean };
}

async function ibanTaken(iban: string, exceptId?: string): Promise<boolean> {
  const rows = await query('select 1 from beneficiaries where iban = $1 and ($2::bigint is null or id <> $2) limit 1', [iban, exceptId ?? null]);

  return rows.length > 0;
}

export async function createBeneficiaryAction(_: BeneficiaryFormState, data: FormData): Promise<BeneficiaryFormState> {
  const admin = await requireAdmin();
  const { errors, clean } = validate(data, true);

  if (!errors.iban && (await ibanTaken(clean.iban))) errors.iban = 'هذا الآيبان مسجّل لمستفيد آخر.';
  if (Object.keys(errors).length > 0) return { errors, values: clean };

  const id = await transaction(async (tx) => {
    const [row] = await tx.query<{ id: string }>(
      `insert into beneficiaries (display_name, account_holder, bank_name, account_number, iban, target_amount, target_deadline, recommended_deadline, wedding_date, status, created_by, created_at, updated_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,'active',$10,${NOW_RIYADH},${NOW_RIYADH}) returning id`,
      [clean.display_name, clean.account_holder, clean.bank_name, clean.account_number, clean.iban, clean.target_amount, clean.target_deadline, clean.recommended_deadline, clean.wedding_date, admin.id],
    );

    await audit(tx, admin.id, 'beneficiary.created', { type: 'beneficiary', id: row.id });

    return row.id;
  });

  revalidatePath('/', 'layout');
  redirect(`/admin/beneficiaries/${id}`);
}

export async function updateBeneficiaryAction(_: BeneficiaryFormState, data: FormData): Promise<BeneficiaryFormState> {
  const admin = await requireAdmin();
  const id = text(data, 'id');

  if (!/^[1-9]\d{0,17}$/.test(id)) return { errors: { form: 'المستفيد غير موجود.' } };

  const { errors, clean } = validate(data, false);

  if (!errors.iban && (await ibanTaken(clean.iban, id))) errors.iban = 'هذا الآيبان مسجّل لمستفيد آخر.';
  if (Object.keys(errors).length > 0) return { errors, values: clean };

  const result = await transaction(async (tx) => {
    const [current] = await tx.query<Record<string, string> & { approved_at: Date | null }>('select * from beneficiaries where id = $1 for update', [id]);

    if (!current) return 'missing' as const;

    const changed = BANK_FIELDS.filter((f) => String(current[f]) !== clean[f]);

    if (changed.length > 0 && text(data, 'confirm_bank') !== '1') return { confirm: changed };

    const revoke = changed.length > 0 && current.approved_at !== null;

    await tx.query(
      `update beneficiaries set display_name=$1, account_holder=$2, bank_name=$3, account_number=$4, iban=$5, target_amount=$6, target_deadline=$7, recommended_deadline=$8, wedding_date=$9,
         approved_by = case when $11 then null else approved_by end, approved_at = case when $11 then null else approved_at end,
         approval_revoked_at = case when $11 then ${NOW_RIYADH} else approval_revoked_at end, updated_at=${NOW_RIYADH} where id=$10`,
      [clean.display_name, clean.account_holder, clean.bank_name, clean.account_number, clean.iban, clean.target_amount, clean.target_deadline, clean.recommended_deadline, clean.wedding_date, id, revoke],
    );

    if (changed.length > 0) await audit(tx, admin.id, 'beneficiary.bank_account_updated', { type: 'beneficiary', id }, { fields: changed, approval_revoked: revoke });

    return 'ok' as const;
  });

  if (result === 'missing') return { errors: { form: 'المستفيد غير موجود.' }, values: clean };
  if (typeof result === 'object') return { errors: {}, values: clean, confirmBank: result.confirm.map((f) => LABELS[f]) };

  revalidatePath('/', 'layout');

  return { errors: {}, values: clean };
}

/** اعتماد/إلغاء/إغلاق/إعادة فتح مستفيد. المدير وحده يعيد الاعتماد بعد تعديل بنكي. */
export async function beneficiaryStateAction(data: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = text(data, 'id');
  const op = text(data, 'op');

  if (!/^[1-9]\d{0,17}$/.test(id)) return;

  await transaction(async (tx) => {
    if (op === 'approve') {
      const done = await tx.query(`update beneficiaries set approved_by=$1, approved_at=${NOW_RIYADH}, approval_revoked_at=null, updated_at=${NOW_RIYADH} where id=$2 and approved_at is null returning id`, [admin.id, id]);

      if (done.length) await audit(tx, admin.id, 'beneficiary.approved', { type: 'beneficiary', id });
    } else if (op === 'close' || op === 'reopen') {
      const closing = op === 'close';
      const done = await tx.query(
        `update beneficiaries set status=$1, closed_at = ${closing ? NOW_RIYADH : 'null'}, updated_at=${NOW_RIYADH} where id=$2 and status <> $1 returning id`,
        [closing ? 'closed' : 'active', id],
      );

      if (done.length) await audit(tx, admin.id, closing ? 'beneficiary.closed' : 'beneficiary.reopened', { type: 'beneficiary', id });
    }
  });

  revalidatePath('/', 'layout');
}

export async function transferReviewAction(data: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = text(data, 'id');

  if (!/^[1-9]\d{0,17}$/.test(id)) return;

  const done = await query(`update transfers set review_state='matched', updated_at=${NOW_RIYADH} where id=$1 and review_state='not_reviewed' returning id`, [id]);

  if (done.length) await transaction((tx) => audit(tx, admin.id, 'transfer.matched', { type: 'transfer', id }));

  revalidatePath('/admin/transfers');
}

export async function setUserActiveAction(data: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = text(data, 'id');
  const active = text(data, 'active') === '1';

  if (!/^[1-9]\d{0,17}$/.test(id) || Number(id) === admin.id) return;

  const done = await query(`update users set is_active=$1, session_epoch = session_epoch + 1, updated_at=${NOW_RIYADH} where id=$2 and role='user' returning id`, [active, id]);

  if (done.length) await transaction((tx) => audit(tx, admin.id, active ? 'user.activated' : 'user.deactivated', { type: 'user', id }));

  revalidatePath('/admin/users');
}

export type PasswordState = { error?: string };

/** تغيير كلمة مرور المدير (إجباري بعد كلمة مؤقتة). يُسقط الجلسات الأخرى ويُنشئ جلسة جديدة لهذا الجهاز. */
export async function changePasswordAction(_: PasswordState, data: FormData): Promise<PasswordState> {
  const admin = await requireAdmin({ allowPasswordChange: true });
  const current = String(data.get('current') ?? '');
  const next = String(data.get('next') ?? '');
  const confirm = String(data.get('confirm') ?? '');

  const [row] = await query<{ password: string; phone: string }>('select password, phone from users where id = $1', [admin.id]);

  if (!row || !(await verifyPassword(current, row.password))) return { error: 'كلمة المرور الحالية غير صحيحة.' };
  if (next.length < 12) return { error: 'كلمة المرور الجديدة يجب ألا تقل عن 12 حرفًا.' };
  if (next.length > 255) return { error: 'كلمة المرور طويلة جدًا.' };
  if (next === current) return { error: 'اختر كلمة مرور مختلفة عن الحالية.' };
  if (next.replace(/\D/g, '') === row.phone.replace(/\D/g, '') || normalizeSaudiPhone(next) === row.phone) return { error: 'كلمة المرور يجب ألا تساوي رقم الجوال.' };
  if (next !== confirm) return { error: 'تأكيد كلمة المرور غير مطابق.' };

  const [updated] = await query<{ session_epoch: number }>(
    `update users set password = $1, must_change_password = false, session_epoch = session_epoch + 1, updated_at = ${NOW_RIYADH} where id = $2 returning session_epoch`,
    [await hashPassword(next), admin.id],
  );

  await transaction((tx) => audit(tx, admin.id, 'user.password_changed', { type: 'user', id: admin.id }));
  await destroySession();
  await createSession(admin.id, updated.session_epoch);

  redirect('/admin');
}
