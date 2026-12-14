import type { Metadata } from 'next';
import { PasswordForm } from '@/components/admin';
import { requireAdmin } from '@/lib/staff/auth';

export const metadata: Metadata = { title: 'تغيير كلمة المرور' };

export default async function PasswordPage() {
  const user = await requireAdmin({ allowPasswordChange: true });

  return (
    <>
      <h1 className="text-2xl font-bold text-ink">تغيير كلمة المرور</h1>
      <div className="mt-6 max-w-md"><PasswordForm forced={user.mustChangePassword} /></div>
    </>
  );
}
