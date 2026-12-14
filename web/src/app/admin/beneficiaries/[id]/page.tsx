import { requireAdmin } from '@/lib/staff/auth';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BeneficiaryForm } from '@/components/admin';
import { query } from '@/lib/db';
import { beneficiaryStateAction } from '@/lib/staff/actions';

export const metadata: Metadata = { title: 'تعديل مستفيد' };

export default async function EditBeneficiary({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();

  const { id } = await params;

  if (!/^[1-9]\d{0,17}$/.test(id)) notFound();

  const [b] = await query<Record<string, string> & { approved_at: Date | null; approval_revoked_at: Date | null }>('select * from beneficiaries where id = $1', [id]);

  if (!b) notFound();

  const initial = Object.fromEntries(['display_name', 'account_holder', 'bank_name', 'account_number', 'iban', 'target_amount', 'target_deadline', 'recommended_deadline', 'wedding_date'].map((k) => [k, String(b[k])]));
  const approved = b.approved_at !== null;
  const op = (name: string, label: string) => (
    <form action={beneficiaryStateAction}>
      <input type="hidden" name="id" value={id} /><input type="hidden" name="op" value={name} />
      <button className="min-h-11 rounded-[10px] border border-pri px-4 text-sm font-semibold text-pri hover:bg-brass-soft">{label}</button>
    </form>
  );

  return (
    <>
      <h1 className="text-2xl font-bold text-ink">{b.display_name}</h1>
      <p className="mt-2 text-sm text-muted">
        {approved ? 'معتمد' : b.approval_revoked_at ? 'أُلغي اعتماده بعد تعديل بنكي — يلزم إعادة الاعتماد' : 'بانتظار الاعتماد'} · {b.status === 'closed' ? 'مغلق' : 'متاح'}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        {!approved && op('approve', 'اعتماد')}
        {b.status === 'closed' ? op('reopen', 'إعادة فتح') : op('close', 'إغلاق المبادرة')}
      </div>
      <div className="mt-6 max-w-2xl"><BeneficiaryForm id={id} initial={initial} /></div>
    </>
  );
}
