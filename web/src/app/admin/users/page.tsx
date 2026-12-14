import { requireAdmin } from '@/lib/staff/auth';
import type { Metadata } from 'next';
import { query } from '@/lib/db';
import { setUserActiveAction } from '@/lib/staff/actions';

export const metadata: Metadata = { title: 'المبادرون' };

export default async function AdminUsers() {
  await requireAdmin();

  const rows = await query<{ id: string; full_name: string; phone: string; is_active: boolean; transfers: string }>(
    `select u.id, u.full_name, u.phone, u.is_active, count(t.id) as transfers from users u left join transfers t on t.user_id=u.id where u.role='user' group by u.id order by u.id desc limit 500`,
  );

  return (
    <>
      <h1 className="text-2xl font-bold text-ink">المبادرون</h1>
      {rows.length === 0 ? <p className="mt-6 text-muted">لا يوجد مبادرون بعد.</p> : (
        <div className="mt-6 overflow-x-auto rounded-[14px] border border-line">
          <table className="w-full min-w-[32rem] text-sm">
            <thead className="bg-brass-soft"><tr>{['الاسم', 'الجوال', 'الحوالات', 'الحساب'].map((h) => <th key={h} scope="col" className="p-3 text-start font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-line">
                  <td className="p-3">{r.full_name}</td>
                  <td className="p-3" dir="ltr">{r.phone}</td>
                  <td className="p-3">{r.transfers}</td>
                  <td className="p-3">
                    <form action={setUserActiveAction}>
                      <input type="hidden" name="id" value={r.id} /><input type="hidden" name="active" value={r.is_active ? '0' : '1'} />
                      <button className="min-h-11 text-pri hover:underline">{r.is_active ? 'تعطيل' : 'تفعيل'}</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
