import type { Metadata } from 'next';
import { MenuEditor } from '@/components/block-editor';
import { siteMenus } from '@/lib/data';
import { requireAdmin } from '@/lib/staff/auth';

export const metadata: Metadata = { title: 'القوائم' };

export default async function AdminMenus() {
  await requireAdmin();

  const m = await siteMenus();
  const strip = (l: { label: string; url: string }[]) => l.map(({ label, url }) => ({ label, url }));

  return (
    <>
      <h1 className="text-2xl font-bold text-ink">القوائم</h1>
      <p className="mt-2 text-sm text-muted">روابط الرأس والتذييل (حتى 8 في كل قائمة). مثال رابط: /beneficiaries أو /about-us</p>
      <div className="mt-6 max-w-3xl"><MenuEditor header={strip(m.header)} footer={strip(m.footer)} /></div>
    </>
  );
}
