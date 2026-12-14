import { type Block, MAX_INITIATIVE_CARDS, baseHomeBlocks, validBlocks } from './blocks';
import { defaultName } from './branding';
import { query } from './db';
import { firstName, progressPercentage } from './format';
import { isExternal, isSafeLink } from './sanitize';

export type BeneficiaryCard = {
  id: number;
  display_name: string;
  target_amount: string;
  target_deadline: string;
  recommended_deadline: string;
  status: 'active' | 'closed';
  approved_at: Date | null;
  collected: string;
  percentage: number;
  acceptsTransfers: boolean;
};

type BeneficiaryRow = Omit<BeneficiaryCard, 'percentage' | 'acceptsTransfers'>;

/** الأعمدة العامة الآمنة فقط: لا أعمدة بنكية هنا إطلاقًا (Livewire\Beneficiaries\Index::PUBLIC_COLUMNS). */
const PUBLIC_SELECT = `
  b.id, b.display_name, b.target_amount, b.target_deadline, b.recommended_deadline,
  b.status, b.approved_at,
  coalesce((select sum(t.amount) from transfers t where t.beneficiary_id = b.id), 0) as collected
`;

function toCard(row: BeneficiaryRow): BeneficiaryCard {
  return {
    ...row,
    percentage: progressPercentage(String(row.collected), row.target_amount),
    acceptsTransfers: row.approved_at !== null && row.status === 'active',
  };
}

export async function availableBeneficiaries(limit?: number): Promise<BeneficiaryCard[]> {
  const capped = limit === undefined ? null : Math.max(1, Math.min(limit, MAX_INITIATIVE_CARDS));
  const rows = await query<BeneficiaryRow>(
    `select ${PUBLIC_SELECT} from beneficiaries b
     where b.approved_at is not null and b.status = 'active'
     order by b.target_deadline asc, b.id asc ${capped ? 'limit $1' : ''}`,
    capped ? [capped] : [],
  );

  return rows.map(toCard);
}

export async function closedBeneficiaries(): Promise<BeneficiaryCard[]> {
  const rows = await query<BeneficiaryRow>(
    `select ${PUBLIC_SELECT} from beneficiaries b
     where b.status = 'closed'
     order by b.target_deadline desc, b.id asc`,
  );

  return rows.map(toCard);
}

export async function beneficiaryCounts(): Promise<{ available: number; closed: number }> {
  const [row] = await query<{ available: string; closed: string }>(
    `select
       count(*) filter (where approved_at is not null and status = 'active') as available,
       count(*) filter (where status = 'closed') as closed
     from beneficiaries`,
  );

  return { available: Number(row?.available ?? 0), closed: Number(row?.closed ?? 0) };
}

export type BeneficiaryDetail = BeneficiaryCard & {
  wedding_date: string;
  account: { bank_name: string; account_holder: string; account_number: string; iban: string } | null;
};

/**
 * صفحة المستفيد: تُفتح لكل مستفيد موجود بمعلوماته العامة، أما الحساب البنكي فلا يُقرأ من القاعدة
 * إلا للمعتمد المتاح (acceptsTransfers) كي لا تصل بيانات مغلق أو غير معتمد إلى الذاكرة أصلًا.
 */
export async function findBeneficiary(id: number): Promise<BeneficiaryDetail | null> {
  const [row] = await query<BeneficiaryRow & { wedding_date: string }>(
    `select ${PUBLIC_SELECT}, b.wedding_date from beneficiaries b where b.id = $1`,
    [id],
  );

  if (!row) {
    return null;
  }

  const card = toCard(row);
  let account: BeneficiaryDetail['account'] = null;

  if (card.acceptsTransfers) {
    const [bank] = await query<NonNullable<BeneficiaryDetail['account']>>(
      'select bank_name, account_holder, account_number, iban from beneficiaries where id = $1',
      [id],
    );
    account = bank ?? null;
  }

  return { ...card, wedding_date: row.wedding_date, account };
}

export type OverallStats = { initiators: number; receipts: number; total: string };

export async function overallStats(): Promise<OverallStats> {
  const [row] = await query<{ initiators: string; receipts: string; total: string }>(
    `select count(distinct user_id) as initiators, count(*) as receipts, coalesce(sum(amount), 0) as total from transfers`,
  );

  return { initiators: Number(row?.initiators ?? 0), receipts: Number(row?.receipts ?? 0), total: String(row?.total ?? '0') };
}

export type RecentTransfer = { id: number; first_name: string; amount: string; beneficiary_name: string; created_at: Date };

/** أحدث الحوالات: الاسم الأول للمبادر فقط، واسم المستفيد كاملًا (StatsService::recentTransfers). */
export async function recentTransfers(limit = 6): Promise<RecentTransfer[]> {
  const rows = await query<{ id: number; full_name: string; amount: string; display_name: string; created_at: Date }>(
    `select t.id, u.full_name, t.amount, b.display_name, t.created_at
     from transfers t
     join users u on u.id = t.user_id
     join beneficiaries b on b.id = t.beneficiary_id
     order by t.created_at desc, t.id desc limit $1`,
    [limit],
  );

  return rows.map((row) => ({
    id: row.id,
    first_name: firstName(row.full_name),
    amount: row.amount,
    beneficiary_name: row.display_name,
    created_at: row.created_at,
  }));
}

export type PageData = { title: string; seo_description: string | null; blocks: Block[]; published_at: Date | null; updated_at: Date };

type PageRow = {
  title: string;
  seo_description: string | null;
  published_at: Date | null;
  updated_at: Date;
  live_blocks: unknown;
};

/** الكتل المنشورة للزوار = كتل آخر نسخة لصفحة منشورة (Page::liveBlocks). */
async function livePage(where: string, params: unknown[]): Promise<PageData | null> {
  const [row] = await query<PageRow>(
    `select p.title, p.seo_description, p.published_at, p.updated_at,
       (select r.blocks from page_revisions r where r.page_id = p.id order by r.id desc limit 1) as live_blocks
     from pages p where p.status = 'published' and ${where}`,
    params,
  );

  if (!row || row.live_blocks === null || row.live_blocks === undefined) {
    return null;
  }

  return {
    title: row.title,
    seo_description: row.seo_description,
    blocks: validBlocks(row.live_blocks),
    published_at: row.published_at,
    updated_at: row.updated_at,
  };
}

export async function homePage(): Promise<PageData> {
  const page = await livePage(`p.is_system = true and p.slug = 'home'`, []);

  // الصفحة الرئيسية تُنشأ في Laravel عند أول زيارة؛ حتى ذلك الحين نعرض التصميم الأساسي نفسه.
  return (
    page ?? {
      title: defaultName(),
      seo_description: null,
      blocks: baseHomeBlocks(defaultName()),
      published_at: null,
      updated_at: new Date(0),
    }
  );
}

export async function pageBySlug(slug: string): Promise<PageData | null> {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 80) {
    return null;
  }

  return livePage('p.is_system = false and p.slug = $1', [slug]);
}

export async function publishedPageSlugs(): Promise<{ slug: string; lastmod: Date }[]> {
  const rows = await query<{ slug: string; published_at: Date | null; updated_at: Date }>(
    `select slug, published_at, updated_at from pages where status = 'published' and is_system = false order by slug`,
  );

  return rows.map((row) => ({ slug: row.slug, lastmod: row.published_at ?? row.updated_at }));
}

export type MenuLink = { label: string; url: string; external: boolean };
export type SiteMenus = { header: MenuLink[]; footer: MenuLink[] };

const BASE_MENU: SiteMenus = {
  header: [
    { label: 'الرئيسية', url: '/', external: false },
    { label: 'المبادرات', url: '/beneficiaries', external: false },
  ],
  footer: [
    { label: 'الرئيسية', url: '/', external: false },
    { label: 'المبادرات', url: '/beneficiaries', external: false },
    { label: 'سياسة الخصوصية', url: '/privacy', external: false },
    { label: 'الشروط والأحكام', url: '/terms', external: false },
  ],
};

/** روابط القائمتين (SiteMenu::resolve): العنصر المشير إلى صفحة غير منشورة لا يظهر. */
export async function siteMenus(): Promise<SiteMenus> {
  const rows = await query<{
    location: string;
    label: string;
    url: string | null;
    page_id: number | null;
    page_slug: string | null;
    page_status: string | null;
    page_is_system: boolean | null;
  }>(
    `select m.location, m.label, m.url, m.page_id, p.slug as page_slug, p.status as page_status, p.is_system as page_is_system
     from menu_items m left join pages p on p.id = m.page_id
     order by m.position asc, m.id asc`,
  );

  if (rows.length === 0) {
    return BASE_MENU;
  }

  const menus: SiteMenus = { header: [], footer: [] };

  for (const row of rows) {
    let url = row.url;

    if (row.page_id !== null) {
      if (row.page_slug === null || row.page_status !== 'published') {
        continue;
      }

      url = row.page_is_system ? '/' : `/${row.page_slug}`;
    }

    if (url === null || !isSafeLink(url) || (row.location !== 'header' && row.location !== 'footer')) {
      continue;
    }

    menus[row.location].push({ label: row.label, url, external: isExternal(url) });
  }

  return menus;
}
