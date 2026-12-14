// يهيّئ قاعدة البيانات عند البناء: ينشئ مخطط Laravel إن كانت القاعدة فارغة (بدون جدول users)،
// ثم يطبّق جداول الويب (idempotent). لا يمسّ أي بيانات موجودة.
// بدون DATABASE_URL يتخطى (للبناء المحلي).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.log('[init-db] لا يوجد DATABASE_URL — تخطّي.');
  process.exit(0);
}

const read = (f) => readFileSync(fileURLToPath(new URL(`../db/${f}`, import.meta.url)), 'utf8');
const client = new pg.Client({ connectionString: url, ssl: /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: true } });

try {
  await client.connect();
  const { rows } = await client.query("select to_regclass('public.users') as t");
  if (rows[0].t === null) {
    await client.query('begin');
    await client.query(read('000_laravel_schema.sql'));
    await client.query('commit');
    console.log('[init-db] أُنشئ مخطط Laravel (قاعدة فارغة).');
  } else {
    console.log('[init-db] المخطط موجود — لا تغيير.');
  }
  await client.query(read('001_web_tables.sql'));
  console.log('[init-db] جداول الويب جاهزة.');

  // المدير الأول: يُنشأ مرة واحدة فقط إن لم يوجد أي مدير، بكلمة مرور مؤقتة يُجبر على تغييرها عند أول دخول.
  const { ADMIN_BOOTSTRAP_PHONE: bp, ADMIN_BOOTSTRAP_NAME: bn, ADMIN_BOOTSTRAP_PASSWORD: bw } = process.env;

  if (bp && bw) {
    const exists = await client.query("select 1 from users where role = 'admin' limit 1");
    const m = bp.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '').match(/^(?:966|00966|0)?(5\d{8})$/);

    if (exists.rowCount > 0) {
      console.log('[init-db] يوجد مدير — تخطّي إنشاء المدير الأول.');
    } else if (!m) {
      console.error('[init-db] ADMIN_BOOTSTRAP_PHONE غير صحيح — لم يُنشأ المدير.');
    } else {
      const { default: bcrypt } = await import('bcryptjs');
      const hash = `$2y$${(await bcrypt.hash(bw, 12)).slice(4)}`;
      const now = "(now() at time zone 'Asia/Riyadh')";

      await client.query(
        `insert into users (full_name, phone, password, role, is_active, show_contact, session_epoch, must_change_password, created_at, updated_at)
         values ($1, $2, $3, 'admin', true, false, 0, true, ${now}, ${now})
         on conflict (phone) do update set role = 'admin', is_active = true, password = excluded.password, must_change_password = true, session_epoch = users.session_epoch + 1, updated_at = ${now}`,
        [bn || 'مدير الموقع', `+966${m[1]}`, hash],
      );
      console.log('[init-db] أُنشئ المدير الأول بكلمة مرور مؤقتة.');
    }
  }
} catch (e) {
  await client.query('rollback').catch(() => {});
  console.error('[init-db] فشل:', e.message);
  process.exit(1);
} finally {
  await client.end().catch(() => {});
}
