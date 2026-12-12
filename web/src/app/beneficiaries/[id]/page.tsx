import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CopyField } from '@/components/CopyField';
import { DualDate, Progress, StatusBadge, focusRing } from '@/components/ui';
import { getBranding } from '@/lib/branding';
import { findBeneficiary } from '@/lib/data';
import { dualDate, formatMoney, groupIban } from '@/lib/format';
import { siteUrl } from '@/lib/site';

type Params = { params: Promise<{ id: string }> };

function parseId(raw: string): number | null {
  return /^[1-9]\d{0,17}$/.test(raw) ? Number(raw) : null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const id = parseId((await params).id);
  const beneficiary = id === null ? null : await findBeneficiary(id);

  if (!beneficiary) {
    return { title: 'غير موجود' };
  }

  const branding = await getBranding();
  const title = `${beneficiary.display_name} — ${branding.name}`;
  const description = `مبادرة دعم زواج ${beneficiary.display_name}. المبلغ المستهدف ${formatMoney(beneficiary.target_amount)}، والموعد المستهدف ${dualDate(beneficiary.target_deadline)?.hijri ?? ''}.`;
  const url = `${siteUrl()}/beneficiaries/${beneficiary.id}`;

  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url } };
}

export default async function BeneficiaryPage({ params }: Params) {
  const id = parseId((await params).id);
  const beneficiary = id === null ? null : await findBeneficiary(id);

  if (!beneficiary) {
    notFound();
  }

  const { account } = beneficiary;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link
        href={beneficiary.status === 'closed' ? '/beneficiaries?tab=closed' : '/beneficiaries'}
        className="inline-flex min-h-11 items-center text-sm font-semibold text-pri underline-offset-4 hover:underline"
      >
        <span aria-hidden="true" className="me-1">→</span>كل المبادرات
      </Link>

      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <h1 className="min-w-0 break-words text-2xl font-bold leading-10 text-ink">{beneficiary.display_name}</h1>
        <StatusBadge beneficiary={beneficiary} className="mt-2" />
      </div>

      <section className="mt-6 rounded-[14px] border border-line bg-surface p-5">
        <Progress beneficiary={beneficiary} />
        <p className="mt-2 text-sm text-muted">المستهدف: {formatMoney(beneficiary.target_amount)}</p>
      </section>

      {account ? (
        <section aria-labelledby="account-heading" className="mt-6 rounded-[14px] border-2 border-brass bg-surface p-5">
          <h2 id="account-heading" className="text-lg font-bold text-ink">بيانات الحساب للتحويل</h2>
          <p className="mt-1 text-sm leading-6 text-muted">حوّل من تطبيق مصرفك مباشرة إلى هذا الحساب، ثم ارفع الإيصال من لوحتك.</p>

          <dl className="mt-5 grid gap-5">
            <div>
              <dt className="text-sm text-muted">اسم البنك</dt>
              <dd className="mt-1 break-words text-base font-semibold text-ink">{account.bank_name}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">اسم صاحب الحساب</dt>
              <dd className="mt-1 break-words text-base font-semibold text-ink">{account.account_holder}</dd>
            </div>
            <CopyField label="رقم الحساب" value={account.account_number} />
            <CopyField label="الآيبان" value={account.iban} display={groupIban(account.iban)} />
          </dl>

          <p className="mt-5 border-t border-line pt-4 text-sm text-ink">
            حوّلت؟ ارفع الإيصال ليدخل الإحصائيات فورًا.{' '}
            {/* الرفع يخدمه Laravel: يوجّه المسجَّل إلى النموذج، وغير المسجَّل إلى الدخول أولًا. */}
            <a href={`/transfers?beneficiary=${beneficiary.id}`} className={`inline-flex min-h-11 items-center font-semibold text-pri underline-offset-4 hover:underline ${focusRing}`}>
              ارفع الإيصال
            </a>
          </p>
        </section>
      ) : (
        <p role="note" className="mt-6 rounded-[14px] border border-line bg-surface p-5 text-ink">
          {beneficiary.status === 'closed'
            ? 'هذه المبادرة مغلقة ولا تستقبل حوالات جديدة، لذلك لا تُعرض بيانات حسابها.'
            : 'بيانات الحساب غير متاحة لهذه المبادرة حاليًا.'}
        </p>
      )}

      <section aria-labelledby="dates-heading" className="mt-6 rounded-[14px] border border-line bg-surface p-5">
        <h2 id="dates-heading" className="text-lg font-bold text-ink">المواعيد</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-3">
          <DualDate label="الموعد المستهدف" date={beneficiary.target_deadline} withCountdown={beneficiary.acceptsTransfers} />
          <DualDate label="الموعد المستحسن" date={beneficiary.recommended_deadline} withCountdown={beneficiary.acceptsTransfers} />
          <DualDate label="موعد الزواج" date={beneficiary.wedding_date} />
        </dl>
      </section>
    </div>
  );
}
