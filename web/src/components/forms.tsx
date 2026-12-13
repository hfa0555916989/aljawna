'use client';

import Script from 'next/script';
import { useActionState, type ReactNode } from 'react';
import { loginAction, registerAction, type FormState } from '@/lib/auth/actions';
import { createTransferAction, type TransferFormState } from '@/lib/transfers';

const input =
  'mt-1.5 block w-full min-h-11 rounded-[10px] border border-line bg-surface px-3 py-2 text-base text-ink placeholder:text-muted focus:border-pri focus:outline-none focus-visible:ring-2 focus-visible:ring-pri/40 aria-invalid:border-bad';
const submit =
  'min-h-11 rounded-[10px] bg-pri px-4 py-2 text-base font-semibold text-pri-ink hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pri disabled:opacity-60';
const formBox = 'flex flex-col gap-5 rounded-[14px] border border-line bg-surface p-4 sm:p-6';
const empty: FormState = { errors: {} };

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-ink">{label}</label>
      {children}
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">{hint}</p>}
      {error && <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm text-bad">{error}</p>}
    </div>
  );
}

function Props(id: string, error?: string, hint?: boolean) {
  return {
    id,
    name: id,
    'aria-invalid': error ? (true as const) : undefined,
    'aria-describedby': [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined,
  };
}

function TurnstileBox({ siteKey, error }: { siteKey: string | null; error?: string }) {
  if (!siteKey) return null;

  return (
    <div>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="afterInteractive" />
      <div className="cf-turnstile" data-sitekey={siteKey} data-language="ar" data-theme="auto" data-size="flexible" />
      {error && <p role="alert" className="mt-1.5 text-sm text-bad">{error}</p>}
    </div>
  );
}

export function LoginForm({ siteKey }: { siteKey: string | null }) {
  const [state, action, pending] = useActionState(loginAction, empty);
  const { errors, values = {} } = state;

  return (
    <form action={action} noValidate className={formBox}>
      {errors.phone && <p role="alert" className="rounded-[10px] border border-bad px-3 py-2 text-sm text-bad">{errors.phone}</p>}
      <Field id="phone" label="رقم الجوال">
        <input {...Props('phone')} type="tel" inputMode="tel" dir="ltr" autoComplete="tel" placeholder="05XXXXXXXX" defaultValue={values.phone} className={`${input} text-start`} />
      </Field>
      <Field id="password" label="كلمة المرور">
        <input {...Props('password')} type="password" autoComplete="current-password" className={`${input} text-start`} />
      </Field>
      <TurnstileBox siteKey={siteKey} error={errors.turnstile} />
      <button type="submit" disabled={pending} className={submit}>دخول</button>
      <p className="text-center text-sm text-muted">
        ليس لديك حساب؟ <a href="/register" className="inline-flex min-h-11 items-center font-medium text-pri underline-offset-4 hover:underline">أنشئ حسابًا</a>
      </p>
    </form>
  );
}

export function RegisterForm({ siteKey }: { siteKey: string | null }) {
  const [state, action, pending] = useActionState(registerAction, empty);
  const { errors, values = {} } = state;

  return (
    <form action={action} noValidate className={formBox}>
      {errors.form && <p role="alert" className="rounded-[10px] border border-bad px-3 py-2 text-sm text-bad">{errors.form}</p>}
      {/* مصيدة للروبوتات: مخفية عن المستخدمين */}
      <div aria-hidden="true" className="absolute -start-[9999px]">
        <label>الموقع<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <Field id="full_name" label="الاسم الكامل" error={errors.full_name}>
        <input {...Props('full_name', errors.full_name)} type="text" autoComplete="name" defaultValue={values.full_name} className={input} />
      </Field>
      <Field id="phone" label="رقم الجوال" error={errors.phone}>
        <input {...Props('phone', errors.phone)} type="tel" inputMode="tel" dir="ltr" autoComplete="tel" placeholder="05XXXXXXXX" defaultValue={values.phone} className={`${input} text-start`} />
      </Field>
      <Field id="phone_confirmation" label="تأكيد رقم الجوال" error={errors.phone_confirmation}>
        <input {...Props('phone_confirmation', errors.phone_confirmation)} type="tel" inputMode="tel" dir="ltr" autoComplete="off" defaultValue={values.phone_confirmation} className={`${input} text-start`} />
      </Field>
      <Field id="password" label="كلمة المرور" error={errors.password}>
        <input {...Props('password', errors.password)} type="password" autoComplete="new-password" className={`${input} text-start`} />
      </Field>
      <Field id="password_confirmation" label="تأكيد كلمة المرور">
        <input {...Props('password_confirmation')} type="password" autoComplete="new-password" className={`${input} text-start`} />
      </Field>
      <TurnstileBox siteKey={siteKey} error={errors.turnstile} />
      <button type="submit" disabled={pending} className={submit}>إنشاء الحساب</button>
    </form>
  );
}

export function TransferForm({ beneficiaries, preselected, today }: { beneficiaries: { id: number; display_name: string }[]; preselected: string; today: string }) {
  const [state, action, pending] = useActionState<TransferFormState, FormData>(createTransferAction, { errors: {} });
  const { errors, values = {} } = state;
  const selected = values.beneficiary_id ?? preselected;

  return (
    <form action={action} noValidate className={`${formBox} gap-6`}>
      {errors.form && <p role="alert" className="rounded-[10px] border border-bad px-3 py-2 text-sm text-bad">{errors.form}</p>}

      <fieldset>
        <legend className="text-sm font-medium text-ink">المستفيد الذي حوّلت إليه</legend>
        <div className="mt-2 grid gap-2">
          {beneficiaries.map((beneficiary) => (
            <label key={beneficiary.id} className="flex min-h-11 cursor-pointer items-start gap-3 rounded-[10px] border border-line px-3 py-2.5 has-checked:border-pri has-checked:bg-brass-soft has-focus-visible:ring-2 has-focus-visible:ring-pri/40">
              <input type="radio" name="beneficiary_id" value={beneficiary.id} defaultChecked={selected === String(beneficiary.id)} className="mt-1 size-4 shrink-0 accent-pri" />
              <span className="min-w-0 break-words font-semibold leading-6 text-ink">{beneficiary.display_name}</span>
            </label>
          ))}
        </div>
        {errors.beneficiary_id && <p role="alert" className="mt-1.5 text-sm text-bad">{errors.beneficiary_id}</p>}
      </fieldset>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field id="amount" label="المبلغ (ر.س)" error={errors.amount} hint="بالريال، كما في الإيصال.">
          <input {...Props('amount', errors.amount, true)} type="text" inputMode="decimal" dir="ltr" autoComplete="off" placeholder="500" defaultValue={values.amount} className={`${input} text-start`} />
        </Field>
        <Field id="transferred_on" label="تاريخ الحوالة" error={errors.transferred_on}>
          <input {...Props('transferred_on', errors.transferred_on)} type="date" dir="ltr" max={today} defaultValue={values.transferred_on ?? today} className={`${input} text-start`} />
        </Field>
      </div>

      <Field id="bank_reference" label="رقم العملية (اختياري)" error={errors.bank_reference} hint="الرقم المرجعي للعملية كما في الإيصال، إن وُجد.">
        <input {...Props('bank_reference', errors.bank_reference, true)} type="text" dir="ltr" autoComplete="off" defaultValue={values.bank_reference} className={`${input} text-start`} />
      </Field>

      <Field id="receipt" label="الإيصال" error={errors.receipt} hint="صورة أو ملف الإيصال: JPG أو PNG أو PDF، حتى 4 ميجابايت.">
        <input
          {...Props('receipt', errors.receipt, true)}
          type="file"
          accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
          className="mt-1.5 block min-h-11 w-full rounded-[10px] border border-dashed border-line bg-surface p-2 text-sm text-ink file:me-3 file:min-h-10 file:cursor-pointer file:rounded-[8px] file:border-0 file:bg-pri file:px-4 file:text-sm file:font-semibold file:text-pri-ink focus:border-pri focus:outline-none aria-invalid:border-bad"
        />
      </Field>

      <button type="submit" disabled={pending} className={submit}>{pending ? 'جارٍ رفع الملف…' : 'رفع الحوالة'}</button>
    </form>
  );
}
