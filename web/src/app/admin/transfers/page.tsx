import { requireAdmin } from '@/lib/staff/auth';
import type { Metadata } from 'next';
import { query } from '@/lib/db';
import { formatMoney } from '@/lib/format';
import { transferReviewAction } from '@/lib/staff/actions';

export const metadata: Metadata = { title: 'الحوالات' };

const STATE: Record<string, string> = { not_reviewed: 'بلا مراجعة', matched: 'مطابقة', commented: 'عليها تعليق', final_reviewed: 'مراجعة نهائية' };

export default async function AdminTransfers() {
  await requireAdmin();

  const rows = await query<{ id: string; amount: string; transferred_on: string; review_state: string; is_repeated: boolean; receipt_path: string | null; full_name: string; display_name: string }>(
    `select t.id, t.amount, t.transferred_on, t.review_state, t.is_repeated, t.receipt_path, u.full_name, b.display_name
     from transfers t join users u on u.id=t.user_id join beneficiaries b on b.id=t.beneficiary_id order by t.id desc limit 200`,
  );

  return (
    <>
      <h1 className="text-2xl font-bold text-ink">الحوالات</h1>
      {rows.length === 0 ? <p className="mt-6 text-muted">لا توجد حوالات بعد.</p> : (
        <div className="mt-6 overflow-x-auto rounded-[14px] border border-line">
          <table className="w-full min-w-[40rem] text-sm">
            <thead className="bg-brass-soft"><tr>{['المبادر', 'المستفيد', 'المبلغ', 'التاريخ', 'الحالة', ''].map((h) => <th key={h} scope="col" className="p-3 text-start font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-line align-top">
                  <td className="p-3">{r.full_name}</td>
                  <td className="p-3">{r.display_name}</td>
                  <td className="p-3" dir="ltr">{formatMoney(r.amount)}{r.is_repeated && ' ⚠'}</td>
                  <td className="p-3" dir="ltr">{r.transferred_on}</td>
                  <td className="p-3">{STATE[r.review_state] ?? r.review_state}</td>
                  <td className="p-3">
                    <div className="flex flex-wrap items-center gap-3">
                      {r.receipt_path && <a href={`/receipts/${r.id}`} target="_blank" rel="noopener" className="text-pri hover:underline">الإيصال</a>}
                      {r.review_state === 'not_reviewed' && (
                        <form action={transferReviewAction}><input type="hidden" name="id" value={r.id} /><button className="min-h-11 text-pri hover:underline">مطابقة</button></form>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-sm text-muted">⚠ حوالة مكررة الإيصال. التعليقات والمراجعة النهائية والتكليف ستضاف مع المشرفين.</p>
    </>
  );
}
