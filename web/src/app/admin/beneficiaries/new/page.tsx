import { requireAdmin } from '@/lib/staff/auth';
import type { Metadata } from 'next';
import { BeneficiaryForm } from '@/components/admin';

export const metadata: Metadata = { title: 'إضافة مستفيد' };

export default async function NewBeneficiary() {
  await requireAdmin();

  return (
    <>
      <h1 className="text-2xl font-bold text-ink">إضافة مستفيد</h1>
      <p className="mt-2 text-sm text-muted">يبدأ غير معتمد، ولا يظهر للعامة حتى تعتمده.</p>
      <div className="mt-6 max-w-2xl"><BeneficiaryForm /></div>
    </>
  );
}
