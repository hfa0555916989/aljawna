import { query } from './db';
import { uploadUrl } from './site';

type PaletteEntry = { light: string; dark: string };

/** نسخة من config/branding.php (لوحة الألوان المعتمدة). */
const PALETTE: Record<'primary' | 'secondary', Record<string, PaletteEntry>> = {
  primary: {
    navy: { light: '#1F2A44', dark: '#7A8DC4' },
    forest: { light: '#0F4C45', dark: '#3FA593' },
  },
  secondary: {
    gold: { light: '#9D7824', dark: '#E6B94D' },
    brass: { light: '#B58A2A', dark: '#D6AC54' },
  },
};

const DEFAULTS = { primary: 'navy', secondary: 'gold' } as const;
const DEFAULT_LOGO_HEIGHT = 32;

export type Branding = {
  name: string;
  lightLogoUrl: string;
  darkLogoUrl: string;
  iconUrl: string;
  headerLogoHeight: number;
  footerLogoHeight: number;
  css: string;
};

type BrandingRow = {
  initiative_name: string;
  logo_light_path: string | null;
  logo_dark_path: string | null;
  icon_path: string | null;
  logo_height: number | null;
  primary_color_key: string;
  secondary_color_key: string;
};

export function defaultName(): string {
  return process.env.SITE_NAME || 'مبادرة العجاونة';
}

export async function getBranding(): Promise<Branding> {
  const [row] = await query<BrandingRow>('select * from site_branding where id = 1');

  const primary = PALETTE.primary[row?.primary_color_key ?? ''] ?? PALETTE.primary[DEFAULTS.primary];
  const secondary = PALETTE.secondary[row?.secondary_color_key ?? ''] ?? PALETTE.secondary[DEFAULTS.secondary];
  const headerHeight = Math.max(24, Math.min(120, Number(row?.logo_height ?? DEFAULT_LOGO_HEIGHT)));

  return {
    name: row?.initiative_name || defaultName(),
    lightLogoUrl: row?.logo_light_path ? uploadUrl(row.logo_light_path) : '/brand/ajawna-wordmark-light-transparent.svg',
    darkLogoUrl: row?.logo_dark_path ? uploadUrl(row.logo_dark_path) : '/brand/ajawna-wordmark-dark-transparent.svg',
    iconUrl: row?.icon_path ? uploadUrl(row.icon_path) : '/brand/ajawna-mark.svg',
    headerLogoHeight: headerHeight,
    footerLogoHeight: Math.round(headerHeight * 0.75),
    css: `:root{--pri:${primary.light};--brass:${secondary.light}}@media (prefers-color-scheme: dark){:root{--pri:${primary.dark};--brass:${secondary.dark}}}`,
  };
}
