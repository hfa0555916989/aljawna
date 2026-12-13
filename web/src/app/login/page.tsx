import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/forms';
import { currentUser } from '@/lib/auth/session';
import { turnstileSiteKey } from '@/lib/auth/turnstile';

export const metadata: Metadata = { title: 'تسجيل الدخول', robots: { index: false, follow: false } };

export default async function LoginPage() {
  if (await currentUser()) redirect('/dashboard');

  return (
    <div className="mx-auto w-full max-w-md px-3 py-8 sm:px-4">
      <h1 className="text-2xl font-bold text-ink">تسجيل الدخول</h1>
      <div className="mt-6"><LoginForm siteKey={turnstileSiteKey()} /></div>
    </div>
  );
}
