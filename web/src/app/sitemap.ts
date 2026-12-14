import type { MetadataRoute } from 'next';
import { publishedPageSlugs } from '@/lib/data';
import { siteUrl } from '@/lib/site';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = await publishedPageSlugs();

  return [
    { url: `${siteUrl()}/` },
    { url: `${siteUrl()}/beneficiaries` },
    ...pages.map((page) => ({ url: `${siteUrl()}/${page.slug}`, lastModified: page.lastmod })),
  ];
}
