import type { Metadata } from 'next';
import { PageEditor } from '@/components/block-editor';
import { requireAdmin } from '@/lib/staff/auth';

export const metadata: Metadata = { title: 'صفحة جديدة' };

export default async function NewPage() {
  await requireAdmin();

  return (
    <>
      <h1 className="text-2xl font-bold text-ink">صفحة جديدة</h1>
      <div className="mt-6 max-w-3xl"><PageEditor /></div>
    </>
  );
}
