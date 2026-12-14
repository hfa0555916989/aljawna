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

## المرحلة 2: المبادر كاملًا (منقولة)
| الميزة | ملاحظات |
|---|---|
| التسجيل والدخول والخروج | نفس قواعد Laravel (اسم من 4 كلمات، جوال سعودي، حقل مصيدة، Turnstile، حدّ تسجيل/ساعة لكل IP، قفل بعد 5 محاولات فاشلة). تجزئات كلمات المرور القديمة (`$2y$`) تعمل كما هي |
| لوحة المبادر | المؤشرات، مواعيد المبادرة، أحدث الحوالات |
| رفع حوالة | تحقق النوع الفعلي، إعادة ترميز الصور (تُسقط الحمولات المخفية)، حدّ الأبعاد، حدّ يومي، كشف التكرار، قفل المستخدم داخل معاملة واحدة |
| حوالاتي وعرض الإيصال | الإيصال لصاحبه فقط، `no-store` وCSP مقيّد |

الجلسات في جدول `web_sessions` (رمز عشوائي، يُخزَّن sha256 فقط)، وتسقط عند تعطيل الحساب أو تغيّر `users.session_epoch`.
الإيصالات تُخزَّن في جدول `receipt_files` داخل القاعدة نفسها، فتنتقل مع `pg_dump` ولا تحتاج تخزينًا آخر.

### فروق مقصودة عن Laravel (يجب معرفتها)
- **حجم الإيصال 4MB بدل 5MB**: حدّ Vercel لجسم الطلب 4.5MB.
- **قفل الدخول مبسّط**: يُحسب من `login_attempts` بمدة ثابتة، بلا مضاعفة المدة مع التكرار.
- **الجلسة بانتهاء ثابت** (`SESSION_LIFETIME_MINUTES`) بلا تجديد منزلق.
- **المشرفون والمدير لا يدخلون من Next**: دخولهم عبر `/staff-login` (يُمرَّر إلى Laravel) حتى تُنقل لوحة الإدارة. إيصالات الحوالات الجديدة موجودة في `receipt_files` ولا يراها Laravel، فمراجعتها في لوحة الإدارة تنتظر المرحلة 3.

### ما بقي (مراحل لاحقة)
- **المرحلة 3**: لوحة الإدارة (Filament) والمراجعة والمشرفون والصلاحيات وبناء الصفحات والهوية، والتحقق بخطوتين، واستعادة كلمة المرور وطلباتها، ودعوات المشرفين، ونموذج الرسائل.
- **المرحلة 4**: النسخ الاحتياطي والاستعادة، المراقبة والتنبيهات، حذف الإيصالات بعد مدة الاحتفاظ، والأوامر المجدولة (Vercel Cron).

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

## نقل قاعدة البيانات إلى Neon (Vercel)
**تهيئة تلقائية:** عند كل بناء يشغّل `scripts/init-db.mjs` (قبل `next build`): إن كانت القاعدة بلا جدول `users` ينشئ مخطط Laravel الكامل من `db/000_laravel_schema.sql` (٣٠ جدولًا مع سجل الترحيلات)، ثم يطبّق `db/001_web_tables.sql`. لا يمسّ قاعدة فيها بيانات. بدونه لا يلزم إنشاء الجداول يدويًا.
عند استعادة نسخة قديمة بـ `migrate-db.sh` استعدها **قبل** أول بناء (القاعدة الفارغة تمامًا)، أو أفرغ مخطط `public` أولًا.
1. من لوحة Vercel: Storage → Create Database → Neon (Postgres). انسخ `DATABASE_URL` (Direct، غير المجمَّع، للنقل).
2. أوقف الكتابة على الموقع القديم (صيانة)، ثم:
   ```bash
   SOURCE_DATABASE_URL=<القديمة> TARGET_DATABASE_URL=<Neon> ./scripts/migrate-db.sh
   ```
   يصدّر ويستعيد في قاعدة فارغة، ويشغّل `db/001_web_tables.sql`، ويقارن أعداد صفوف كل جدول، ويفشل عند أي اختلاف.
3. الإيصالات القديمة: نزّل قرص `receipts` من Laravel إلى مجلد ثم `DATABASE_URL=<Neon> node scripts/import-receipts.mjs <المجلد>`.
4. ضع `DATABASE_URL` (المجمَّع pooled) في متغيرات Vercel، وحدّث Laravel ليتصل بالقاعدة الجديدة إن بقي يخدم الإدارة.

## ملاحظات
- `UPLOADS_BASE_URL` يجب أن يشير للرابط العام لقرص رفع الشعار وصور الصفحات في Laravel.
- الصفحات تُقرأ من القاعدة عند كل طلب (الرئيسية والخرائط تُخزَّن دقيقة/ساعة)، فأي نشر من اللوحة يظهر فورًا تقريبًا.
