import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth/session';
import { query } from '@/lib/db';
import { dualDate, formatMoney } from '@/lib/format';

export const metadata: Metadata = { title: 'حوالاتي', robots: { index: false, follow: false } };

export default async function MyTransfersPage({ searchParams }: { searchParams: Promise<{ created?: string }> }) {
  const user = await currentUser();

  if (!user) redirect('/login');

  const transfers = await query<{ id: string; amount: string; transferred_on: string; receipt_path: string | null; display_name: string }>(
    `select t.id, t.amount, t.transferred_on, t.receipt_path, b.display_name
     from transfers t join beneficiaries b on b.id = t.beneficiary_id
     where t.user_id = $1 order by t.transferred_on desc, t.id desc`,
    [user.id],
  );
  const created = (await searchParams).created === '1';

  return (
    <div className="mx-auto w-full max-w-3xl px-3 py-8 sm:px-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-ink">حوالاتي</h1>
        <Link href="/transfers" className="inline-flex min-h-11 items-center rounded-[10px] bg-pri px-5 text-sm font-semibold text-pri-ink hover:opacity-90">رفع حوالة جديدة</Link>
      </div>
      <p className="mt-2 leading-7 text-muted">كل الحوالات التي بادرت بها، وكل منها داخل في الإحصائيات منذ رفع إيصالها.</p>

      {created && <p role="status" className="mt-4 rounded-[10px] border border-good px-3 py-2 text-sm text-good">رُفعت حوالتك ودخلت الإحصائيات.</p>}

      {transfers.length === 0 ? (
        <p className="mt-6 rounded-[14px] border border-line bg-surface p-6 text-center text-muted">لم ترفع أي حوالة بعد.</p>
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {transfers.map((transfer) => (
            <li key={transfer.id} className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-line bg-surface p-4">
              <div className="min-w-0">
                <p className="break-words font-semibold text-ink">{transfer.display_name}</p>
                <p className="mt-0.5 text-sm text-muted"><span dir="ltr">{formatMoney(transfer.amount)}</span> · {dualDate(transfer.transferred_on)?.gregorian}</p>
              </div>
              {transfer.receipt_path ? (
                <a href={`/receipts/${transfer.id}`} target="_blank" rel="noopener" aria-label={`عرض إيصال حوالة ${formatMoney(transfer.amount)} إلى ${transfer.display_name}`} className="inline-flex min-h-11 items-center rounded-[10px] border border-pri px-4 text-sm font-semibold text-pri hover:bg-brass-soft">عرض الإيصال</a>
              ) : (
                <span className="text-sm text-muted">حُذفت صورة الإيصال بعد انتهاء مدة الاحتفاظ، وتبقى الحوالة محتسبة.</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
