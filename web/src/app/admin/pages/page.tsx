import type { Metadata } from 'next';
import Link from 'next/link';
import { query } from '@/lib/db';
import { openHomePageAction } from '@/lib/staff/content';
import { requireAdmin } from '@/lib/staff/auth';

export const metadata: Metadata = { title: 'الصفحات' };

export default async function AdminPages() {
  await requireAdmin();

  const rows = await query<{ id: string; slug: string; title: string; status: string; is_system: boolean }>(`select id, slug, title, status, is_system from pages order by is_system desc, id desc`);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-ink">الصفحات</h1>
        <div className="flex gap-3">
          <form action={openHomePageAction}><button className="min-h-11 rounded-[10px] border border-pri px-4 text-sm font-semibold text-pri">تعديل الصفحة الرئيسية</button></form>
          <Link href="/admin/pages/new" className="inline-flex min-h-11 items-center rounded-[10px] bg-pri px-4 text-sm font-semibold text-pri-ink">صفحة جديدة</Link>
        </div>
      </div>
      <div className="mt-6 overflow-x-auto rounded-[14px] border border-line">
        <table className="w-full min-w-[28rem] text-sm">
          <thead className="bg-brass-soft"><tr>{['العنوان', 'الرابط', 'الحالة', ''].map((h) => <th key={h} scope="col" className="p-3 text-start font-semibold">{h}</th>)}</tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={4} className="p-3 text-muted">لا صفحات بعد. الرئيسية تعرض التصميم الأساسي حتى تنشر تعديلاتك.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-line">
                <td className="p-3">{r.title}{r.is_system && ' (الرئيسية)'}</td>
                <td className="p-3" dir="ltr">{r.is_system ? '/' : `/${r.slug}`}</td>
                <td className="p-3">{r.status === 'published' ? 'منشورة' : 'مسودة'}</td>
                <td className="p-3"><Link href={`/admin/pages/${r.id}`} className="text-pri hover:underline">تعديل</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
