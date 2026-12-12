const laravelOrigin = (process.env.LARAVEL_ORIGIN || '').replace(/\/+$/, '');
const adminPath = (process.env.ADMIN_PATH || 'hq-7r3m9k').replace(/^\/+|\/+$/g, '');

/**
 * المسارات التي يخدمها Laravel (الدخول واللوحات والرفع والجلسات). تُمرَّر عبر Vercel
 * على النطاق نفسه، فتبقى روابط القوائم والأزرار (/login و/register...) صالحة دون تغيير.
 * بلا LARAVEL_ORIGIN لا تُفعَّل (مثلًا في التطوير المحلي للواجهة وحدها).
 */
const laravelPaths = [
  '/login',
  '/register',
  '/forgot-password',
  '/reset/:token',
  '/admin-reset/:token',
  '/dashboard',
  '/logout',
  '/transfers',
  '/my-transfers',
  '/receipts/:id',
  '/join/:token',
  '/admin-join/:token',
  '/two-factor/:path*',
  '/livewire/:path*',
  '/livewire-:hash/:path*',
  '/build/:path*',
  '/storage/:path*',
  `/${adminPath}`,
  `/${adminPath}/:path*`,
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  async rewrites() {
    if (!laravelOrigin) {
      return [];
    }

    return {
      beforeFiles: laravelPaths.map((source) => ({
        source,
        destination: `${laravelOrigin}${source}`,
      })),
    };
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
};

export default nextConfig;
