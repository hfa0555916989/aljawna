import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { RegisterForm } from '@/components/forms';
import { currentUser } from '@/lib/auth/session';
import { turnstileSiteKey } from '@/lib/auth/turnstile';

export const metadata: Metadata = { title: 'إنشاء حساب', robots: { index: false, follow: false } };

export default async function RegisterPage() {
  if (await currentUser()) redirect('/dashboard');

  return (
    <div className="mx-auto w-full max-w-md px-3 py-8 sm:px-4">
      <h1 className="text-2xl font-bold text-ink">إنشاء حساب</h1>
      <div className="mt-6"><RegisterForm siteKey={turnstileSiteKey()} /></div>
    </div>
  );
}
