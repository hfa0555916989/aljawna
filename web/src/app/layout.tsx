import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { getBranding } from '@/lib/branding';
import { currentUser } from '@/lib/auth/session';
import { siteMenus } from '@/lib/data';
import { DEFAULT_DESCRIPTION, googleSiteVerification, isIndexableEnvironment, siteUrl } from '@/lib/site';
import './globals.css';

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', colorScheme: 'light dark' };

export async function generateMetadata(): Promise<Metadata> {
  const branding = await getBranding();
  const verification = googleSiteVerification();

  return {
    metadataBase: new URL(siteUrl()),
    title: branding.name,
    description: DEFAULT_DESCRIPTION,
    icons: { icon: branding.iconUrl },
    robots: isIndexableEnvironment() ? undefined : { index: false, follow: false },
    verification: verification ? { google: verification } : undefined,
    openGraph: { type: 'website', siteName: branding.name, locale: 'ar_SA' },
    twitter: { card: 'summary' },
  };
}

const navLink = 'min-h-11 flex items-center px-2 text-ink hover:text-pri';

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [branding, menus, user] = await Promise.all([getBranding(), siteMenus(), currentUser()]);

  return (
    <html lang="ar" dir="rtl">
      <head>
        <style dangerouslySetInnerHTML={{ __html: branding.css }} />
      </head>
      <body className="safe-area-x flex min-h-screen flex-col bg-bg text-ink antialiased">
        <header className="safe-area-top border-b border-line">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 px-4 py-2">
            <Link href="/" className="flex min-h-11 items-center gap-2 whitespace-nowrap">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={branding.lightLogoUrl} alt={branding.name} className="w-auto max-w-[70vw] object-contain dark:hidden" style={{ height: branding.headerLogoHeight }} data-branding-logo="light" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={branding.darkLogoUrl} alt={branding.name} className="hidden w-auto max-w-[70vw] object-contain dark:block" style={{ height: branding.headerLogoHeight }} data-branding-logo="dark" />
            </Link>

            <nav aria-label="القائمة الرئيسية" className="flex flex-wrap items-center gap-x-1 whitespace-nowrap text-sm sm:gap-x-3">
              {menus.header.map((link, index) => (
                <a key={index} href={link.url} {...(link.external ? { rel: 'noopener noreferrer' } : {})} className={navLink} data-menu="header">
                  {link.label}
                </a>
              ))}
              {user ? (
                <Link href="/dashboard" className={navLink}>لوحتي</Link>
              ) : (
                <>
                  <Link href="/login" className={navLink}>الدخول</Link>
                  <Link href="/register" className={navLink}>إنشاء حساب</Link>
                </>
              )}
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="safe-area-bottom mt-8 border-t border-line">
          <div className="mx-auto flex max-w-6xl flex-col items-center gap-2 px-4 py-6 text-sm text-muted">
            {menus.footer.length > 0 && (
              <nav aria-label="قائمة التذييل" className="mb-2 flex flex-wrap items-center justify-center gap-x-2">
                {menus.footer.map((link, index) => (
                  <a key={index} href={link.url} {...(link.external ? { rel: 'noopener noreferrer' } : {})} className={navLink} data-menu="footer">
                    {link.label}
                  </a>
                ))}
              </nav>
            )}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={branding.lightLogoUrl} alt={branding.name} className="w-auto max-w-[70vw] object-contain dark:hidden" style={{ height: branding.footerLogoHeight }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={branding.darkLogoUrl} alt={branding.name} className="hidden w-auto max-w-[70vw] object-contain dark:block" style={{ height: branding.footerLogoHeight }} />
            <p>&copy; {new Date().getFullYear()} {branding.name}</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
