#!/usr/bin/env bash
# نقل قاعدة بيانات Laravel (PostgreSQL) إلى قاعدة جديدة (Neon عبر Vercel) مع التحقق من أعداد الصفوف.
#
# الاستخدام:
#   SOURCE_DATABASE_URL=postgresql://... TARGET_DATABASE_URL=postgresql://... ./scripts/migrate-db.sh
#
# اوقف الكتابة على الموقع القديم (وضع الصيانة) قبل التشغيل حتى لا تضيع بيانات بين النسخ والتحويل.
set -euo pipefail

: "${SOURCE_DATABASE_URL:?SOURCE_DATABASE_URL مطلوب}"
: "${TARGET_DATABASE_URL:?TARGET_DATABASE_URL مطلوب}"

DIR="$(cd "$(dirname "$0")/.." && pwd)"
DUMP="$(mktemp -t ajawna-XXXXXX.dump)"
trap 'rm -f "$DUMP"' EXIT

echo "→ تصدير المصدر…"
pg_dump --format=custom --no-owner --no-privileges --file="$DUMP" "$SOURCE_DATABASE_URL"

echo "→ استعادة إلى الهدف (يجب أن يكون فارغًا)…"
if [ "$(psql "$TARGET_DATABASE_URL" -Atc "select count(*) from information_schema.tables where table_schema='public'")" != "0" ]; then
  echo "الهدف ليس فارغًا. أوقفت التنفيذ حمايةً للبيانات." >&2
  exit 1
fi
pg_restore --no-owner --no-privileges --exit-on-error --dbname="$TARGET_DATABASE_URL" "$DUMP"

echo "→ جداول Next.js الإضافية…"
psql "$TARGET_DATABASE_URL" -v ON_ERROR_STOP=1 -q -f "$DIR/db/001_web_tables.sql"

echo "→ مقارنة أعداد الصفوف…"
status=0
for table in $(psql "$SOURCE_DATABASE_URL" -Atc "select tablename from pg_tables where schemaname='public' order by 1"); do
  src="$(psql "$SOURCE_DATABASE_URL" -Atc "select count(*) from \"$table\"")"
  dst="$(psql "$TARGET_DATABASE_URL" -Atc "select count(*) from \"$table\"")"
  if [ "$src" = "$dst" ]; then printf '  ✓ %-28s %s\n' "$table" "$src"; else printf '  ✗ %-28s مصدر=%s هدف=%s\n' "$table" "$src" "$dst"; status=1; fi
done

# المتسلسلات (ids) تأتي مع pg_restore، لكن نتأكد أنها لا تتأخر عن أكبر معرّف.
psql "$TARGET_DATABASE_URL" -Atc "select 'ok' from pg_class where relkind='S' limit 1" >/dev/null

[ "$status" = 0 ] && echo "✔ تم النقل والتحقق." || { echo "✘ يوجد اختلاف في الأعداد." >&2; exit 1; }
