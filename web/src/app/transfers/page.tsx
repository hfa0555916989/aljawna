import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { TransferForm } from '@/components/forms';
import { currentUser } from '@/lib/auth/session';
import { query } from '@/lib/db';
import { NOW_RIYADH } from '@/lib/db';

export const metadata: Metadata = { title: 'رفع حوالة', robots: { index: false, follow: false } };

export default async function NewTransferPage({ searchParams }: { searchParams: Promise<{ beneficiary?: string }> }) {
  const user = await currentUser();

  if (!user) redirect('/login');
  if (user.role !== 'user') redirect('/dashboard');

  const limit = Number(process.env.TRANSFERS_DAILY_LIMIT ?? 10) || 10;
  const [{ n }] = await query<{ n: string }>(`select count(*) as n from transfers where user_id = $1 and created_at >= date_trunc('day', ${NOW_RIYADH})`, [user.id]);
  const beneficiaries = await query<{ id: number; display_name: string }>(
    `select id, display_name from beneficiaries where approved_at is not null and status = 'active' order by target_deadline, id`,
  );
  const requested = (await searchParams).beneficiary ?? '';
  const preselected = beneficiaries.some((b) => String(b.id) === requested) ? requested : '';
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(new Date());

  return (
    <div className="mx-auto w-full max-w-2xl px-3 py-8 sm:px-4">
      <h1 className="text-2xl font-bold text-ink">رفع حوالة</h1>
      <p className="mt-2 leading-7 text-muted">بعد تحويلك إلى حساب المستفيد من تطبيق مصرفك، أرفق الإيصال هنا فتدخل حوالتك الإحصائيات فورًا.</p>

      <div className="mt-6">
        {Number(n) >= limit ? (
          <p role="alert" className="rounded-[14px] border border-bad bg-surface p-5 text-bad">بلغت الحد اليومي لرفع الحوالات ({limit}). يمكنك الرفع مجددًا غدًا.</p>
        ) : beneficiaries.length === 0 ? (
          <p className="rounded-[14px] border border-line bg-surface p-6 text-center text-muted">لا توجد مبادرات متاحة لاستقبال الحوالات حاليًا.</p>
        ) : (
          <TransferForm beneficiaries={beneficiaries} preselected={preselected} today={today} />
        )}
      </div>
    </div>
  );
}
