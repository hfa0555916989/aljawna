import type { Metadata } from 'next';
import { BlockRenderer } from '@/components/Blocks';
import { getBranding } from '@/lib/branding';
import { homePage } from '@/lib/data';
import { DEFAULT_DESCRIPTION, siteUrl } from '@/lib/site';

export async function generateMetadata(): Promise<Metadata> {
  const home = await homePage();

  return {
    title: home.title,
    description: home.seo_description ?? DEFAULT_DESCRIPTION,
    alternates: { canonical: siteUrl() },
    openGraph: { title: home.title, description: home.seo_description ?? DEFAULT_DESCRIPTION, url: siteUrl() },
  };
}

export default async function HomePage() {
  const [home, branding] = await Promise.all([homePage(), getBranding()]);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', name: branding.name, url: `${siteUrl()}/`, inLanguage: 'ar' },
      { '@type': 'Organization', name: branding.name, url: `${siteUrl()}/`, logo: new URL(branding.iconUrl, siteUrl()).toString() },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <BlockRenderer blocks={home.blocks} title={home.title} />
    </>
  );
}
