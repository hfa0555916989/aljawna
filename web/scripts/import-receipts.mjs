// يستورد ملفات الإيصالات القديمة (من مجلد تنزّله من قرص receipts في Laravel) إلى جدول receipt_files.
// الاستخدام: DATABASE_URL=... node scripts/import-receipts.mjs ./receipts-dir
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import pg from 'pg';

const dir = process.argv[2];
if (!dir || !process.env.DATABASE_URL) {
  console.error('الاستخدام: DATABASE_URL=... node scripts/import-receipts.mjs <مجلد>');
  process.exit(1);
}

const types = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', pdf: 'application/pdf' };
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

let imported = 0;
for (const name of await readdir(dir)) {
  const type = types[path.extname(name).slice(1).toLowerCase()];
  if (!type || !/^[A-Za-z0-9]{40}\.(jpg|png|pdf)$/.test(name)) continue;
  await client.query(
    'insert into receipt_files (path, content_type, content) values ($1,$2,$3) on conflict (path) do nothing',
    [name, type, await readFile(path.join(dir, name))],
  );
  imported++;
}
console.log(`استُورد ${imported} ملفًا.`);
await client.end();
