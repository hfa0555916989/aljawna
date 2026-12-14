import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-center">
      <p className="text-5xl font-bold text-brass" dir="ltr">404</p>
      <h1 className="mt-4 text-2xl font-bold text-ink">الصفحة غير موجودة</h1>
      <p className="mt-2 text-muted">ربما حُذف الرابط أو كُتب بشكل غير صحيح.</p>
      <Link href="/" className="mt-6 inline-flex min-h-11 items-center justify-center rounded-[10px] bg-pri px-5 text-base font-semibold text-pri-ink hover:opacity-90">
        العودة إلى الرئيسية
      </Link>
    </div>
  );
}
