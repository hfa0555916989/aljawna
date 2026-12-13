import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { DualDate, focusRing } from '@/components/ui';
import { logoutAction } from '@/lib/auth/actions';
import { currentUser } from '@/lib/auth/session';
import { availableBeneficiaries, beneficiaryCounts, overallStats, recentTransfers } from '@/lib/data';
import { formatMoney, progressPercentage, timeAgo } from '@/lib/format';
import { query } from '@/lib/db';

export const metadata: Metadata = { title: 'لوحتي', robots: { index: false, follow: false } };

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ b?: string }> }) {
  const user = await currentUser();

  if (!user) redirect('/login');

  const [counts, stats, recent, beneficiaries, [target]] = await Promise.all([
    beneficiaryCounts(),
    overallStats(),
    recentTransfers(),
    availableBeneficiaries(),
    query<{ total: string }>(`select coalesce(sum(target_amount), 0) as total from beneficiaries where approved_at is not null`),
  ]);
  const requested = (await searchParams).b;
  const selected = beneficiaries.find((b) => String(b.id) === requested) ?? beneficiaries[0];
  const progress = progressPercentage(stats.total, target.total);
  const average = stats.receipts > 0 ? (Number(stats.total) / stats.receipts).toFixed(2) : '0';

  const cards: [string, string, string | number][] = [
    ['available', 'مبادرات متاحة', counts.available],
    ['closed', 'مبادرات مغلقة', counts.closed],
    ['initiators', 'من حوّلوا', stats.initiators],
    ['total', 'إجمالي الحوالات', formatMoney(stats.total)],
    ['receipts', 'الإيصالات المرفقة', stats.receipts],
    ['average', 'متوسط الحوالة', formatMoney(average)],
    ['remaining', 'نسبة المتبقي', `${100 - progress}%`],
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-ink">لوحتي</h1>
        <form action={logoutAction}>
          <button type="submit" className="inline-flex min-h-11 items-center rounded-[10px] border border-line px-4 text-sm font-semibold text-ink hover:bg-surface">تسجيل الخروج</button>
        </form>
      </div>
      <p className="mt-2 break-words text-muted">مرحبًا، {user.full_name}</p>

      {user.role === 'user' ? (
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/transfers" className="inline-flex min-h-11 items-center rounded-[10px] bg-pri px-5 text-sm font-semibold text-pri-ink hover:opacity-90">رفع حوالة</Link>
          <Link href="/my-transfers" className="inline-flex min-h-11 items-center rounded-[10px] border border-line px-5 text-sm font-semibold text-ink hover:bg-surface">حوالاتي</Link>
        </div>
      ) : (
        <p className="mt-6 rounded-[10px] border border-line bg-surface p-4 text-sm text-muted">حساب إدارة: ادخل لوحة الإدارة من بوابة الإدارة.</p>
      )}

      <section aria-labelledby="cards-heading" className="mt-8">
        <h2 id="cards-heading" className="text-xl font-bold text-ink">مؤشرات المبادرة</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {cards.map(([key, label, value]) => (
            <div key={key} className="rounded-[14px] border border-line bg-surface p-4">
              <span className="block text-2xl font-bold text-brass sm:text-3xl" dir="ltr" data-stat={key}>{value}</span>
              <span className="mt-1 block text-sm font-semibold text-muted">{label}</span>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="dates-heading" className="mt-8 rounded-[14px] border border-line bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="dates-heading" className="text-lg font-bold text-ink">مواعيد مبادرة</h2>
          {beneficiaries.length > 0 && (
            <form method="get" className="flex items-center gap-2 text-sm">
              <label className="sr-only" htmlFor="b">اختر مبادرة</label>
              <select id="b" name="b" defaultValue={selected?.id} className="min-h-11 rounded-[10px] border border-line bg-surface px-3 text-sm text-ink">
                {beneficiaries.map((option) => <option key={option.id} value={option.id}>{option.display_name}</option>)}
              </select>
              <button type="submit" className={`min-h-11 rounded-[10px] border border-pri px-4 font-semibold text-pri ${focusRing}`}>عرض</button>
            </form>
          )}
        </div>
        {selected ? (
          <dl className="mt-4 grid gap-4 sm:grid-cols-3">
            <DualDate label="الموعد المستهدف" date={selected.target_deadline} withCountdown />
            <DualDate label="الموعد المستحسن" date={selected.recommended_deadline} withCountdown />
          </dl>
        ) : (
          <p className="mt-4 text-muted">لا توجد مبادرات متاحة حاليًا.</p>
        )}
      </section>

      <section aria-labelledby="latest-heading" className="mt-8 rounded-[14px] border border-line bg-surface p-5">
        <h2 id="latest-heading" className="text-lg font-bold text-ink">أحدث المبادرات</h2>
        {recent.length === 0 ? (
          <p className="mt-3 text-muted">لا توجد حوالات بعد.</p>
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {recent.map((transfer) => (
              <li key={transfer.id} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-3 text-sm last:border-b-0 last:pb-0">
                <span className="text-ink"><span className="font-semibold">{transfer.first_name}</span> حوّل <span className="font-semibold" dir="ltr">{formatMoney(transfer.amount)}</span> لدعم <span className="font-semibold">{transfer.beneficiary_name}</span></span>
                <span className="shrink-0 text-xs text-muted">{timeAgo(transfer.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
