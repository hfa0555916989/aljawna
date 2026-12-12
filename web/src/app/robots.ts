import type { MetadataRoute } from 'next';
import { headers } from 'next/headers';
import { isIndexableEnvironment, siteHost, siteUrl } from '@/lib/site';

/** النطاق الأساسي فقط يُفهرس؛ أي نطاق آخر (معاينات Vercel، *.vercel.app) يُمنع (App\Support\Seo). */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const host = ((await headers()).get('x-forwarded-host') ?? (await headers()).get('host') ?? '').toLowerCase();

  if (isIndexableEnvironment() && host === siteHost()) {
    return { rules: { userAgent: '*', disallow: '' }, sitemap: `${siteUrl()}/sitemap.xml` };
  }

  return { rules: { userAgent: '*', disallow: '/' } };
}
