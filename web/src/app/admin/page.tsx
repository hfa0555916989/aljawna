import { requireAdmin } from '@/lib/staff/auth';
import Link from 'next/link';
import { query } from '@/lib/db';
import { formatMoney } from '@/lib/format';

export default async function AdminHome() {
  await requireAdmin();

  const [s] = await query<{ pending: string; active: string; closed: string; transfers: string; unreviewed: string; total: string; users: string }>(
    `select (select count(*) from beneficiaries where approved_at is null) pending,
            (select count(*) from beneficiaries where status='active' and approved_at is not null) active,
            (select count(*) from beneficiaries where status='closed') closed,
            (select count(*) from transfers) transfers,
            (select count(*) from transfers where review_state='not_reviewed') unreviewed,
            (select coalesce(sum(amount),0) from transfers) total,
            (select count(*) from users where role='user') users`,
  );
  const cards: [string, string | number, string][] = [
    ['بانتظار الاعتماد', s.pending, '/admin/beneficiaries'],
    ['مستفيدون متاحون', s.active, '/admin/beneficiaries'],
    ['مستفيدون مغلقون', s.closed, '/admin/beneficiaries'],
    ['حوالات بلا مراجعة', s.unreviewed, '/admin/transfers'],
    ['إجمالي الحوالات', formatMoney(s.total), '/admin/transfers'],
    ['المبادرون', s.users, '/admin/users'],
  ];

  return (
    <>
      <h1 className="text-2xl font-bold text-ink">لوحة الإدارة</h1>
      <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {cards.map(([label, value, href]) => (
          <li key={label}>
            <Link href={href} className="block rounded-[14px] border border-line bg-surface p-4 hover:bg-brass-soft">
              <span className="block text-3xl font-bold text-pri" dir="ltr">{value}</span>
              <span className="mt-1 block text-sm text-muted">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
