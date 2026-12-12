/** إعدادات الموقع من البيئة. */

export function siteUrl(): string {
  return (process.env.SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');
}

export function siteHost(): string {
  return new URL(siteUrl()).host.toLowerCase();
}

/** رابط عام لملف على قرص الرفع في Laravel (شعار، أيقونة، صورة كتلة). */
export function uploadUrl(path: string): string {
  const base = (process.env.UPLOADS_BASE_URL || '').replace(/\/+$/, '');

  return `${base}/${path.replace(/^\/+/, '')}`;
}

export function googleSiteVerification(): string | null {
  const token = process.env.GOOGLE_SITE_VERIFICATION;

  return token ? token : null;
}

/** معاينات Vercel (وكل بيئة غير الإنتاج) لا تُفهرس أبدًا. */
export function isIndexableEnvironment(): boolean {
  const vercelEnv = process.env.VERCEL_ENV;

  return vercelEnv === undefined || vercelEnv === 'production';
}

export const DEFAULT_DESCRIPTION =
  'مبادرة لدعم زواج مستفيدين متزوجين مسجّلين: اختر مستفيدًا، وحوّل إلى حسابه البنكي مباشرة، ثم ارفع إيصالك ليدخل الإحصائيات فورًا.';
