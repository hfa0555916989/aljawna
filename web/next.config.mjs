const laravelOrigin = (process.env.LARAVEL_ORIGIN || '').replace(/\/+$/, '');
const adminPath = (process.env.ADMIN_PATH || 'hq-7r3m9k').replace(/^\/+|\/+$/g, '');

/**
 * المسارات التي ما زال Laravel يخدمها (استعادة كلمة المرور، دعوات المشرفين، لوحة الإدارة، Livewire). تُمرَّر عبر Vercel
 * على النطاق نفسه، فتبقى روابط القوائم والأزرار (/login و/register...) صالحة دون تغيير.
 * بلا LARAVEL_ORIGIN لا تُفعَّل (مثلًا في التطوير المحلي للواجهة وحدها).
 */
const laravelPaths = [
  '/admin-reset/:token',
  '/join/:token',
  '/admin-join/:token',
  '/forgot-password',
  '/reset/:token',
  '/two-factor/:path*',
  '/livewire/:path*',
  '/livewire-:hash/:path*',
  '/build/:path*',
  '/storage/:path*',
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: import.meta.dirname,
  poweredByHeader: false,
  // حدّ جسم الطلب في Vercel 4.5MB (إيصال حتى 4MB).
  experimental: { serverActions: { bodySizeLimit: '4.5mb' } },
  async rewrites() {
    // مسار الإدارة القديم (ADMIN_PATH) يُوجَّه إلى لوحة Next الجديدة تحت /admin.
    const adminRewrites = [
      { source: `/${adminPath}`, destination: '/admin' },
      { source: `/${adminPath}/:path*`, destination: '/admin/:path*' },
    ];

    return {
      beforeFiles: [
        ...adminRewrites,
        ...(laravelOrigin ? laravelPaths.map((source) => ({ source, destination: `${laravelOrigin}${source}` })) : []),
      ],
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
