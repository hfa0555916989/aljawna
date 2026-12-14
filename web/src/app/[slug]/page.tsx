import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BlockRenderer } from '@/components/Blocks';
import { getBranding } from '@/lib/branding';
import { pageBySlug } from '@/lib/data';
import { DEFAULT_DESCRIPTION, siteUrl } from '@/lib/site';

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const page = await pageBySlug(slug);

  if (!page) {
    return { title: 'غير موجود' };
  }

  const branding = await getBranding();
  const title = `${page.title} — ${branding.name}`;
  const description = page.seo_description ?? DEFAULT_DESCRIPTION;
  const url = `${siteUrl()}/${slug}`;

  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url } };
}

export default async function CmsPage({ params }: Params) {
  const { slug } = await params;
  const page = await pageBySlug(slug);

  if (!page || page.blocks.length === 0) {
    notFound();
  }

  return <BlockRenderer blocks={page.blocks} title={page.title} />;
}
