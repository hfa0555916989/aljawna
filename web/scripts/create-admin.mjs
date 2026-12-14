// ينشئ حساب مدير أو يرفع حسابًا موجودًا إلى مدير. كلمة المرور من متغير بيئة فقط ولا تُطبع.
//   ADMIN_PHONE=05XXXXXXXX ADMIN_NAME="الاسم" ADMIN_PASSWORD=... DATABASE_URL=... node scripts/create-admin.mjs
import bcrypt from 'bcryptjs';
import pg from 'pg';

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
const { ADMIN_PHONE, ADMIN_NAME, ADMIN_PASSWORD } = process.env;

if (!url || !ADMIN_PHONE || !ADMIN_NAME || !ADMIN_PASSWORD) {
  console.error('المطلوب: DATABASE_URL وADMIN_PHONE وADMIN_NAME وADMIN_PASSWORD');
  process.exit(1);
}

const digits = ADMIN_PHONE.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '');
const m = digits.match(/^(?:966|00966|0)?(5\d{8})$/);

if (!m) {
  console.error('رقم الجوال غير صحيح');
  process.exit(1);
}
if (ADMIN_PASSWORD.length < 12) {
  console.error('كلمة مرور المدير 12 حرفًا على الأقل');
  process.exit(1);
}

const phone = `+966${m[1]}`;
const hash = `$2y$${(await bcrypt.hash(ADMIN_PASSWORD, 12)).slice(4)}`;
const client = new pg.Client({ connectionString: url, ssl: /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: true } });

await client.connect();
const now = "(now() at time zone 'Asia/Riyadh')";
const { rows } = await client.query(
  `insert into users (full_name, phone, password, role, is_active, show_contact, session_epoch, created_at, updated_at)
   values ($1, $2, $3, 'admin', true, false, 0, ${now}, ${now})
   on conflict (phone) do update set role='admin', is_active=true, password=excluded.password, full_name=excluded.full_name, session_epoch=users.session_epoch+1, updated_at=${now}
   returning id`,
  [ADMIN_NAME, phone, hash],
);
console.log(`المدير جاهز (id=${rows[0].id}, الجوال=${phone}).`);
await client.end();
