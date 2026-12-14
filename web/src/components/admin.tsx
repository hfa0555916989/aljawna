'use client';

import { useActionState, type ReactNode } from 'react';
import { changePasswordAction, createBeneficiaryAction, staffLoginAction, updateBeneficiaryAction, type BeneficiaryFormState, type PasswordState } from '@/lib/staff/actions';
import type { FormState } from '@/lib/auth/actions';

const input =
  'mt-1.5 block w-full min-h-11 rounded-[10px] border border-line bg-surface px-3 py-2 text-base text-ink focus:border-pri focus:outline-none focus-visible:ring-2 focus-visible:ring-pri/40 aria-invalid:border-bad';
const submit = 'min-h-11 rounded-[10px] bg-pri px-4 py-2 text-base font-semibold text-pri-ink hover:opacity-90 disabled:opacity-60';
const box = 'flex flex-col gap-5 rounded-[14px] border border-line bg-surface p-4 sm:p-6';

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-ink">{label}</label>
      {children}
      {error && <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm text-bad">{error}</p>}
    </div>
  );
}

const p = (id: string, error?: string) => ({ id, name: id, 'aria-invalid': error ? (true as const) : undefined, 'aria-describedby': error ? `${id}-error` : undefined });

export function StaffLoginForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(staffLoginAction, { errors: {} });
  const { errors, values = {} } = state;

  return (
    <form action={action} noValidate className={box}>
      {errors.phone && <p role="alert" className="rounded-[10px] border border-bad px-3 py-2 text-sm text-bad">{errors.phone}</p>}
      <Field id="phone" label="رقم الجوال">
        <input {...p('phone')} type="tel" dir="ltr" autoComplete="tel" defaultValue={values.phone} className={`${input} text-start`} />
      </Field>
      <Field id="password" label="كلمة المرور">
        <input {...p('password')} type="password" autoComplete="current-password" className={`${input} text-start`} />
      </Field>
      <button type="submit" disabled={pending} className={submit}>دخول</button>
    </form>
  );
}

type BenValues = Record<string, string>;

export function BeneficiaryForm({ initial, id }: { initial?: BenValues; id?: string }) {
  const [state, action, pending] = useActionState<BeneficiaryFormState, FormData>(id ? updateBeneficiaryAction : createBeneficiaryAction, { errors: {} });
  const { errors } = state;
  const v: BenValues = { ...(initial ?? {}), ...(state.values ?? {}) };
  const t = (name: string, label: string, extra: Record<string, string> = {}) => (
    <Field id={name} label={label} error={errors[name]}>
      <input {...p(name, errors[name])} defaultValue={v[name] ?? ''} className={input} {...extra} />
    </Field>
  );

  return (
    <form action={action} noValidate className={box}>
      {id && <input type="hidden" name="id" value={id} />}
      {errors.form && <p role="alert" className="rounded-[10px] border border-bad px-3 py-2 text-sm text-bad">{errors.form}</p>}
      {state.confirmBank && (
        <div role="alert" className="rounded-[10px] border border-brass px-3 py-3 text-sm text-ink">
          <p className="font-semibold">تغيير بيانات بنكية: {state.confirmBank.join('، ')}</p>
          <p className="mt-1 text-muted">سيُلغى اعتماد المستفيد ويختفي من القوائم العامة حتى تعيد اعتماده.</p>
          <label className="mt-2 flex min-h-11 items-center gap-2"><input type="checkbox" name="confirm_bank" value="1" /> أؤكد التغيير</label>
        </div>
      )}
      {!errors.form && Object.keys(errors).length === 0 && state.values && !state.confirmBank && id && <p role="status" className="text-sm text-ok">تم الحفظ.</p>}
      {t('display_name', 'الاسم الظاهر للعامة')}
      {t('account_holder', 'اسم صاحب الحساب')}
      {t('bank_name', 'البنك')}
      {t('account_number', 'رقم الحساب', { dir: 'ltr', inputMode: 'numeric', autoComplete: 'off' })}
      {t('iban', 'الآيبان', { dir: 'ltr', autoComplete: 'off', placeholder: 'SA0000000000000000000000' })}
      {t('target_amount', 'المبلغ المستهدف (ر.س)', { dir: 'ltr', inputMode: 'decimal' })}
      {t('target_deadline', 'الموعد المستهدف', { type: 'date', dir: 'ltr' })}
      {t('recommended_deadline', 'الموعد المستحسن', { type: 'date', dir: 'ltr' })}
      {t('wedding_date', 'موعد الزواج', { type: 'date', dir: 'ltr' })}
      <button type="submit" disabled={pending} className={submit}>{id ? 'حفظ التعديلات' : 'إضافة المستفيد'}</button>
    </form>
  );
}

export function PasswordForm({ forced }: { forced: boolean }) {
  const [state, action, pending] = useActionState<PasswordState, FormData>(changePasswordAction, {});

  return (
    <form action={action} noValidate className={box}>
      {forced && <p role="status" className="rounded-[10px] border border-brass px-3 py-2 text-sm text-ink">كلمة المرور الحالية مؤقتة. غيّرها قبل المتابعة.</p>}
      {state.error && <p role="alert" className="rounded-[10px] border border-bad px-3 py-2 text-sm text-bad">{state.error}</p>}
      <Field id="current" label="كلمة المرور الحالية"><input {...p('current')} type="password" autoComplete="current-password" className={`${input} text-start`} /></Field>
      <Field id="next" label="كلمة المرور الجديدة (12 حرفًا على الأقل)"><input {...p('next')} type="password" autoComplete="new-password" className={`${input} text-start`} /></Field>
      <Field id="confirm" label="تأكيد كلمة المرور الجديدة"><input {...p('confirm')} type="password" autoComplete="new-password" className={`${input} text-start`} /></Field>
      <button type="submit" disabled={pending} className={submit}>تغيير كلمة المرور</button>
    </form>
  );
}
