import { requireAdmin } from '@/lib/staff/auth';
import type { Metadata } from 'next';
import Link from 'next/link';
import { query } from '@/lib/db';
import { formatMoney } from '@/lib/format';

export const metadata: Metadata = { title: 'المستفيدون' };

export default async function AdminBeneficiaries() {
  await requireAdmin();

  const rows = await query<{ id: string; display_name: string; status: string; approved_at: Date | null; target_amount: string; collected: string }>(
    `select b.id, b.display_name, b.status, b.approved_at, b.target_amount, coalesce(sum(t.amount),0) as collected
     from beneficiaries b left join transfers t on t.beneficiary_id=b.id group by b.id order by b.id desc`,
  );

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-ink">المستفيدون</h1>
        <Link href="/admin/beneficiaries/new" className="inline-flex min-h-11 items-center rounded-[10px] bg-pri px-4 text-sm font-semibold text-pri-ink">إضافة مستفيد</Link>
      </div>
      {rows.length === 0 ? <p className="mt-6 text-muted">لا يوجد مستفيدون بعد.</p> : (
        <div className="mt-6 overflow-x-auto rounded-[14px] border border-line">
          <table className="w-full min-w-[32rem] text-sm">
            <thead className="bg-brass-soft text-start"><tr>{['الاسم', 'الحالة', 'المجموع / المستهدف', ''].map((h) => <th key={h} scope="col" className="p-3 text-start font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-line">
                  <td className="p-3">{r.display_name}</td>
                  <td className="p-3">{r.approved_at ? (r.status === 'closed' ? 'مغلق' : 'معتمد') : 'بانتظار الاعتماد'}</td>
                  <td className="p-3" dir="ltr">{formatMoney(r.collected)} / {formatMoney(r.target_amount)}</td>
                  <td className="p-3"><Link href={`/admin/beneficiaries/${r.id}`} className="text-pri hover:underline">فتح</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
