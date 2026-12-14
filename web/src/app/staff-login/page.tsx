import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { StaffLoginForm } from '@/components/admin';
import { currentUser } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'دخول الإدارة', robots: { index: false, follow: false } };

export default async function StaffLoginPage() {
  const user = await currentUser();

  if (user?.role === 'admin') redirect('/admin');

  return (
    <div className="mx-auto w-full max-w-md px-3 py-8 sm:px-4">
      <h1 className="text-2xl font-bold text-ink">دخول الإدارة</h1>
      <div className="mt-6"><StaffLoginForm /></div>
    </div>
  );
}
