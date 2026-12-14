import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageEditor } from '@/components/block-editor';
import { validBlocks } from '@/lib/blocks';
import { query } from '@/lib/db';
import { requireAdmin } from '@/lib/staff/auth';
import { unpublishPageAction } from '@/lib/staff/content';

export const metadata: Metadata = { title: 'تعديل صفحة' };

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();

  const { id } = await params;

  if (!/^[1-9]\d{0,17}$/.test(id)) notFound();

  const [p] = await query<{ id: string; slug: string; title: string; seo_description: string | null; blocks: unknown; status: string; is_system: boolean }>('select * from pages where id = $1', [id]);

  if (!p) notFound();

  return (
    <>
      <h1 className="text-2xl font-bold text-ink">{p.title}</h1>
      <p className="mt-2 text-sm text-muted">{p.status === 'published' ? 'منشورة — التعديلات لا تظهر للزوار حتى تنشرها.' : 'مسودة — لا تظهر للزوار.'}</p>
      {!p.is_system && p.status === 'published' && (
        <form action={unpublishPageAction} className="mt-3"><input type="hidden" name="id" value={id} /><button className="min-h-11 text-sm text-bad hover:underline">إلغاء النشر</button></form>
      )}
      <div className="mt-6 max-w-3xl">
        <PageEditor page={{ id, title: p.title, slug: p.slug, seo: p.seo_description ?? '', isSystem: p.is_system, status: p.status, blocks: validBlocks(p.blocks) as never }} />
      </div>
    </>
  );
}
