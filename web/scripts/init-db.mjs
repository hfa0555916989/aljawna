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
} catch (e) {
  await client.query('rollback').catch(() => {});
  console.error('[init-db] فشل:', e.message);
  process.exit(1);
} finally {
  await client.end().catch(() => {});
}
