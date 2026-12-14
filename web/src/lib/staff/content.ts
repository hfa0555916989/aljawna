'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { audit } from '../audit';
import { baseHomeBlocks } from '../blocks';
import { containsIban } from '../bank';
import { NOW_RIYADH, query, transaction } from '../db';
import { isSafeLink } from '../sanitize';
import { defaultName } from '../branding';
import { requireAdmin } from './auth';
import { BlockError, normalizeBlocks } from './blocks';

export type PageState = { error?: string; saved?: boolean };
export type MenuState = { error?: string; saved?: boolean };

const RESERVED = new Set([
  'home', 'login', 'register', 'logout', 'dashboard', 'transfers', 'my-transfers', 'receipts', 'beneficiaries', 'admin', 'staff-login', 'forgot-password', 'reset',
  'join', 'admin-join', 'admin-reset', 'two-factor', 'livewire', 'build', 'storage', 'api', 'robots', 'sitemap', 'password',
]);
const MAX_PAGES = 50;
const isId = (v: string) => /^[1-9]\d{0,17}$/.test(v);
const t = (d: FormData, k: string) => String(d.get(k) ?? '').trim();

function parseBlocks(d: FormData) {
  let raw: unknown;

  try {
    raw = JSON.parse(String(d.get('blocks') ?? '[]'));
  } catch {
    throw new BlockError('محتوى الصفحة غير صالح.');
  }

  return normalizeBlocks(raw);
}

/** يضمن وجود صفحة الرئيسية (نظامية) بمسودة من التصميم الأساسي، ويعيد معرّفها. */
async function ensureHomePage(): Promise<string> {
  const [row] = await query<{ id: string }>(`select id from pages where is_system = true and slug = 'home'`);

  if (row) return row.id;

  const [created] = await query<{ id: string }>(
    `insert into pages (slug, title, blocks, status, is_system, created_at, updated_at) values ('home', $1, $2::jsonb, 'draft', true, ${NOW_RIYADH}, ${NOW_RIYADH})
     on conflict do nothing returning id`,
    [defaultName(), JSON.stringify(baseHomeBlocks(defaultName()))],
  );

  if (created) return created.id;

  return (await query<{ id: string }>(`select id from pages where is_system = true and slug = 'home'`))[0].id;
}

export async function openHomePageAction(): Promise<void> {
  await requireAdmin();
  redirect(`/admin/pages/${await ensureHomePage()}`);
}

export async function savePageAction(_: PageState, data: FormData): Promise<PageState> {
  const admin = await requireAdmin();
  const id = t(data, 'id');
  const publish = t(data, 'intent') === 'publish';
  const title = t(data, 'title');
  const seo = t(data, 'seo_description');
  let slug = t(data, 'slug').toLowerCase();

  try {
    if (id && !isId(id)) return { error: 'الصفحة غير موجودة.' };

    const [existing] = id ? await query<{ id: string; slug: string; is_system: boolean }>('select id, slug, is_system from pages where id = $1', [id]) : [];

    if (id && !existing) return { error: 'الصفحة غير موجودة.' };
    if (existing?.is_system) slug = existing.slug;

    if (title === '' || title.length > 150) return { error: 'العنوان مطلوب (حتى 150 حرفًا).' };
    if (seo.length > 300) return { error: 'وصف محركات البحث حتى 300 حرف.' };
    if (containsIban(title) || containsIban(seo) || containsIban(slug)) return { error: 'لا تضع رقم آيبان في محتوى الصفحة.' };

    if (!existing) {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 80) return { error: 'الرابط: أحرف إنجليزية صغيرة وأرقام وشرطات فقط.' };

      const admins = (process.env.ADMIN_PATH ?? '').toLowerCase();

      if (RESERVED.has(slug) || slug === admins) return { error: 'هذا الرابط محجوز.' };
    }

    const blocks = parseBlocks(data);

    if (publish && blocks.length === 0) return { error: 'أضف كتلة واحدة على الأقل قبل النشر.' };

    const pageId = await transaction(async (tx) => {
      let pid = existing?.id;

      if (!pid) {
        const [{ count }] = await tx.query<{ count: string }>('select count(*) from pages');

        if (Number(count) >= MAX_PAGES) throw new BlockError(`الحد الأقصى ${MAX_PAGES} صفحة.`);

        const [dupe] = await tx.query('select 1 from pages where slug = $1', [slug]);

        if (dupe) throw new BlockError('هذا الرابط مستخدم لصفحة أخرى.');

        const [row] = await tx.query<{ id: string }>(
          `insert into pages (slug, title, seo_description, blocks, status, is_system, created_at, updated_at) values ($1,$2,$3,$4::jsonb,'draft',false,${NOW_RIYADH},${NOW_RIYADH}) returning id`,
          [slug, title, seo || null, JSON.stringify(blocks)],
        );

        pid = row.id;
        await audit(tx, admin.id, 'page.created', { type: 'page', id: pid }, { slug });
      } else {
        await tx.query(`update pages set title=$1, seo_description=$2, blocks=$3::jsonb, updated_at=${NOW_RIYADH} where id=$4`, [title, seo || null, JSON.stringify(blocks), pid]);
      }

      if (publish) {
        const [rev] = await tx.query<{ id: string }>(`insert into page_revisions (page_id, blocks, author_id, created_at) values ($1,$2::jsonb,$3,${NOW_RIYADH}) returning id`, [pid, JSON.stringify(blocks), admin.id]);

        await tx.query(`update pages set status='published', published_at=${NOW_RIYADH} where id=$1`, [pid]);
        await audit(tx, admin.id, 'page.published', { type: 'page', id: pid }, { slug: existing?.slug ?? slug, revision_id: rev.id });
      }

      return pid;
    });

    revalidatePath('/', 'layout');

    if (!existing) redirect(`/admin/pages/${pageId}`);

    return { saved: true };
  } catch (e) {
    if (e instanceof BlockError) return { error: e.message };

    throw e;
  }
}

export async function unpublishPageAction(data: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = t(data, 'id');

  if (!isId(id)) return;

  // الرئيسية تبقى منشورة دائمًا (تعود للتصميم الأساسي إن لم يوجد نشر).
  const done = await query(`update pages set status='draft', updated_at=${NOW_RIYADH} where id=$1 and is_system=false and status='published' returning id`, [id]);

  if (done.length) await transaction((tx) => audit(tx, admin.id, 'page.unpublished', { type: 'page', id }));

  revalidatePath('/', 'layout');
}

export async function saveMenusAction(_: MenuState, data: FormData): Promise<MenuState> {
  const admin = await requireAdmin();
  const items: { location: string; label: string; url: string; position: number }[] = [];

  for (const location of ['header', 'footer']) {
    const labels = data.getAll(`${location}_label`).map((v) => String(v).trim());
    const urls = data.getAll(`${location}_url`).map((v) => String(v).trim());
    let pos = 0;

    for (let i = 0; i < labels.length; i++) {
      if (labels[i] === '' && (urls[i] ?? '') === '') continue;
      if (labels[i] === '' || labels[i].length > 40) return { error: 'نص كل رابط مطلوب (حتى 40 حرفًا).' };
      if (!isSafeLink(urls[i] ?? '')) return { error: `رابط غير مسموح: «${labels[i]}».` };

      items.push({ location, label: labels[i], url: urls[i], position: pos++ });
    }

    if (pos > 8) return { error: 'الحد الأقصى 8 روابط في كل قائمة.' };
  }

  await transaction(async (tx) => {
    await tx.query('delete from menu_items');

    for (const it of items) {
      await tx.query(`insert into menu_items (location, label, url, "position", created_at, updated_at) values ($1,$2,$3,$4,${NOW_RIYADH},${NOW_RIYADH})`, [it.location, it.label, it.url, it.position]);
    }

    await tx.query(`insert into menu_revisions (items, author_id, created_at) values ($1::jsonb,$2,${NOW_RIYADH})`, [JSON.stringify(items), admin.id]);
    await audit(tx, admin.id, 'menu.updated', { type: 'user', id: admin.id }, { items_count: items.length });
  });

  revalidatePath('/', 'layout');

  return { saved: true };
}
