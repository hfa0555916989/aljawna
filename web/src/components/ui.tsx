import Link from 'next/link';
import type { ReactNode } from 'react';
import type { BeneficiaryCard } from '@/lib/data';
import { countdown, dualDate, formatMoney } from '@/lib/format';

export const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pri';
export const outlineButton = `inline-flex min-h-11 items-center justify-center rounded-[10px] border border-pri px-4 text-sm font-semibold text-pri hover:bg-brass-soft ${focusRing}`;

export function Progress({ beneficiary }: { beneficiary: Pick<BeneficiaryCard, 'id' | 'percentage'> }) {
  const labelId = `progress-${beneficiary.id}`;

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span id={labelId} className="text-muted">نسبة التقدّم</span>
        <span dir="ltr" className="font-bold text-ink">{beneficiary.percentage}%</span>
      </div>
      <progress className="progress-bar mt-1.5" max={100} value={beneficiary.percentage} aria-labelledby={labelId}>
        {beneficiary.percentage}%
      </progress>
    </div>
  );
}

export function StatusBadge({ beneficiary, className = '' }: { beneficiary: Pick<BeneficiaryCard, 'status' | 'acceptsTransfers'>; className?: string }) {
  const isClosed = beneficiary.status === 'closed';

  if (!isClosed && !beneficiary.acceptsTransfers) {
    return null;
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        isClosed ? 'border-line text-muted' : 'border-good text-good'
      } ${className}`}
    >
      {isClosed ? 'مغلقة' : 'متاحة'}
    </span>
  );
}

export function DualDate({ label, date, withCountdown = false }: { label: string; date: string | null | undefined; withCountdown?: boolean }) {
  const dual = dualDate(date);

  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-0.5">
        {dual ? (
          <>
            <span className="block font-semibold text-ink">{dual.hijri}</span>
            <span className="block text-sm text-muted">{dual.gregorian} · {dual.weekday}</span>
            {withCountdown && (
              <span className="mt-1.5 inline-flex rounded-full bg-brass-soft px-2.5 py-0.5 text-xs font-semibold text-ink">{countdown(date)}</span>
            )}
          </>
        ) : (
          <span className="text-muted">غير محدد</span>
        )}
      </dd>
    </div>
  );
}

export function BeneficiaryItem({ beneficiary, headingLevel = 'h2', showRecommended = true }: { beneficiary: BeneficiaryCard; headingLevel?: 'h2' | 'h3'; showRecommended?: boolean }) {
  const Heading = headingLevel;
  const href = `/beneficiaries/${beneficiary.id}`;

  return (
    <li className="flex flex-col gap-4 rounded-[14px] border border-line bg-surface p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <Heading className="min-w-0 break-words text-lg font-bold leading-7 text-ink">
          <Link href={href} className={`hover:text-pri ${focusRing}`}>{beneficiary.display_name}</Link>
        </Heading>
        <StatusBadge beneficiary={beneficiary} />
      </div>

      <div>
        <Progress beneficiary={beneficiary} />
        <p className="mt-1.5 text-sm text-muted">المستهدف: {formatMoney(beneficiary.target_amount)}</p>
      </div>

      <dl className="grid gap-3 border-t border-line pt-4">
        <DualDate label="الموعد المستهدف" date={beneficiary.target_deadline} withCountdown={beneficiary.acceptsTransfers} />
        {showRecommended && (
          <DualDate label="الموعد المستحسن" date={beneficiary.recommended_deadline} withCountdown={beneficiary.acceptsTransfers} />
        )}
      </dl>

      <Link href={href} className={`mt-auto ${outlineButton}`}>
        {beneficiary.acceptsTransfers ? 'التفاصيل وبيانات الحساب' : 'التفاصيل'}
      </Link>
    </li>
  );
}

export function Section({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-6xl px-4 pt-8 ${className}`}>{children}</div>;
}
