# واجهة مبادرة العجاونة (Next.js على Vercel)

الواجهة العامة للموقع بـ Next.js 16 (App Router) + Tailwind 4، تقرأ **قاعدة PostgreSQL نفسها** التي يستخدمها Laravel (قراءة فقط). يبقى Laravel مسؤولًا عن الدخول والتسجيل ولوحة المبادر ولوحة Filament والرفع والبريد.

## ما نُقل (مطابق لـ Laravel)
| المسار | المصدر في Laravel |
|---|---|
| `/` الرئيسية (كتل منشئ الصفحات + التصميم الأساسي عند غياب الصفحة) | `Livewire\Home`، `PageRenderer` |
| `/beneficiaries` (تبويب متاحة/مغلقة عبر `?tab=closed`) | `Livewire\Beneficiaries\Index` |
| `/beneficiaries/{id}` (الحساب البنكي للمعتمد المتاح فقط، ونسخ الرقم/الآيبان) | `Livewire\Beneficiaries\Show` |
| `/{slug}` صفحات منشئ الصفحات المنشورة | `ShowPageController` |
| القوائم، الهوية (الشعار/الألوان)، `robots.txt`، `sitemap.xml`، canonical، JSON-LD | `SiteMenu`، `SiteBranding`، `Seo` |
| التواريخ هجري/ميلادي والعدّ التنازلي، المبالغ، نسبة التقدّم، تنظيف HTML | `HijriDate`، `Money`، `ProgressPercentage`، `SafeHtml` |

الكتل العشر مدعومة: hero، rich_text، image، cards، steps، faq، counters، divider، initiatives، contact.

## ما لم يُنقل بعد (يبقى في Laravel)
الدخول/التسجيل/نسيت كلمة المرور، لوحة المبادر ورفع الإيصالات، لوحة الإدارة (Filament)، روابط الدعوات والتحقق بخطوتين، نموذج "إرسال رسالة" داخل كتلة الاتصال (تظهر أزرار الاتصال وواتساب فقط)، وصفحتا الخصوصية والشروط تُنشآن في Laravel عند أول زيارة (تظهر 404 هنا حتى تُنشآ).
هذه المسارات تُمرَّر إلى Laravel عبر `rewrites` في `next.config.mjs` عند ضبط `LARAVEL_ORIGIN`، فتبقى الروابط على النطاق نفسه.

## الإعداد
```bash
cd web
cp .env.example .env.local   # ثم عبّئ القيم
npm install
npm run dev                  # أو: npm run build && npm start
npm test
```
المتغيرات (انظر `.env.example`): `DATABASE_URL`، `SITE_URL`، `LARAVEL_ORIGIN`، `ADMIN_PATH`، `UPLOADS_BASE_URL`، `GOOGLE_SITE_VERIFICATION`.

## النشر على Vercel
1. أنشئ مشروعًا من المستودع نفسه وعيّن **Root Directory = `web`**.
2. أضف المتغيرات أعلاه في Settings → Environment Variables (للإنتاج).
3. أنشئ في PostgreSQL مستخدمًا بصلاحية `SELECT` فقط على الجداول: `beneficiaries, transfers, users, pages, page_revisions, menu_items, site_branding`، واستخدمه في `DATABASE_URL`. يجب أن تقبل القاعدة اتصالات من Vercel (SSL).
4. الإنتاج يُفهرس على `SITE_URL` فقط؛ معاينات Vercel ونطاقات `*.vercel.app` تحمل `noindex`.
5. يحتاج Laravel أن يثق بالوكيل (`TrustProxies`) وأن يكون `APP_URL` هو نطاق Vercel حتى تصح الروابط الموقَّعة وملفات الجلسة عند التمرير.

## ملاحظات
- `UPLOADS_BASE_URL` يجب أن يشير للرابط العام لقرص رفع الشعار وصور الصفحات في Laravel.
- الصفحات تُقرأ من القاعدة عند كل طلب (الرئيسية والخرائط تُخزَّن دقيقة/ساعة)، فأي نشر من اللوحة يظهر فورًا تقريبًا.
