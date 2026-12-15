import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { logoutAction } from '@/lib/auth/actions';
import { requireAdmin } from '@/lib/staff/auth';

export const metadata: Metadata = { title: { default: 'لوحة الإدارة', template: '%s — الإدارة' }, robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

const links: [string, string][] = [['/admin', 'الرئيسية'], ['/admin/beneficiaries', 'المستفيدون'], ['/admin/transfers', 'الحوالات'], ['/admin/pages', 'الصفحات'], ['/admin/menus', 'القوائم'], ['/admin/users', 'المبادرون'], ['/admin/password', 'كلمة المرور']];

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireAdmin({ allowPasswordChange: true });

  return (
    <div className="mx-auto w-full max-w-6xl px-3 py-6 sm:px-4">
      <nav aria-label="الإدارة" className="mb-6 flex flex-wrap items-center gap-x-2 border-b border-line pb-2 text-sm">
        {links.map(([href, label]) => (
          <Link key={href} href={href} className="flex min-h-11 items-center px-2 font-medium text-ink hover:text-pri">{label}</Link>
        ))}
        <span className="ms-auto text-muted">{user.full_name}</span>
        <form action={logoutAction}><button className="min-h-11 px-2 text-pri hover:underline">خروج</button></form>
      </nav>
      {children}
    </div>
  );
}
