-- جداول إضافية لتطبيق Next.js (تُشغَّل مرة واحدة بعد استعادة قاعدة Laravel). آمنة لإعادة التشغيل.
-- لا تغيّر أي جدول من Laravel، فيبقى تطبيق Laravel يعمل على القاعدة نفسها أثناء الانتقال.

create table if not exists web_sessions (
  id          char(64)     primary key,            -- sha256 للرمز في الكوكي؛ الرمز نفسه لا يُخزَّن
  user_id     bigint       not null references users(id) on delete cascade,
  epoch       integer      not null default 0,     -- يطابق users.session_epoch؛ أي تغيير يُسقط الجلسة
  ip          varchar(45),
  user_agent  text,
  created_at  timestamptz  not null default now(),
  expires_at  timestamptz  not null
);
create index if not exists web_sessions_user_id_idx on web_sessions (user_id);
create index if not exists web_sessions_expires_at_idx on web_sessions (expires_at);

-- الإيصالات: الملف داخل القاعدة نفسها (خاص بطبيعته، ويُنقل مع pg_dump). المسار يطابق transfers.receipt_path.
create table if not exists receipt_files (
  path          varchar(255) primary key,
  content_type  varchar(100) not null,
  content       bytea        not null,
  created_at    timestamptz  not null default now()
);

-- حدّ محاولات التسجيل/الاسترداد لكل IP يُحسب من users وlogin_attempts الموجودين؛ لا جدول إضافي.

-- كلمة مرور مؤقتة: يُجبر صاحب الحساب على تغييرها عند أول دخول (يُضبط عند إنشاء المدير الأول).
alter table users add column if not exists must_change_password boolean not null default false;
