import { containsIban } from '../bank';
import { cleanHtml, isSafeLink } from '../sanitize';
import { BLOCK_TYPES, METRIC_LABELS, type Block } from '../blocks';

/** أنواع الكتل التي يحررها المحرر الحالي (الصورة تنتظر رفع الملفات). */
export const EDITABLE_TYPES = BLOCK_TYPES.filter((t) => t !== 'image');
export const MAX_BLOCKS = 30;
export const MAX_BYTES = 100 * 1024;

export class BlockError extends Error {}

const str = (v: unknown, max: number, label: string, required = false): string => {
  const s = typeof v === 'string' ? v.trim().replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '') : '';

  if (required && s === '') throw new BlockError(`${label}: حقل مطلوب.`);
  if (s.length > max) throw new BlockError(`${label}: الحد الأقصى ${max} حرفًا.`);
  if (containsIban(s)) throw new BlockError(`${label}: لا تضع رقم آيبان في محتوى الصفحة.`);

  return s;
};

const url = (v: unknown, label: string, required = false): string => {
  const s = str(v, 500, label, required);

  if (s !== '' && !isSafeLink(s)) throw new BlockError(`${label}: رابط غير مسموح.`);

  return s;
};

const list = <T,>(v: unknown, min: number, max: number, label: string, map: (x: Record<string, unknown>) => T): T[] => {
  const arr = Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => typeof x === 'object' && x !== null) : [];

  if (arr.length < min) throw new BlockError(`${label}: أضف عنصرًا واحدًا على الأقل.`);
  if (arr.length > max) throw new BlockError(`${label}: الحد الأقصى ${max} عنصرًا.`);

  return arr.map(map);
};

const opt = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, x]) => x !== '' && x !== undefined)) as T;

function normalizeBlock(raw: unknown, n: number): Block {
  const b = (raw ?? {}) as { type?: string; data?: Record<string, unknown> };
  const d = b.data ?? {};
  const at = `الكتلة ${n}`;
  const heading = () => str(d.heading, 150, `${at} — العنوان`);

  switch (b.type) {
    case 'hero':
      return {
        type: 'hero',
        data: opt({
          title: str(d.title, 150, `${at} — العنوان`, true),
          lead: str(d.lead, 500, `${at} — النص`),
          show_counters: d.show_counters === true,
          buttons: list(d.buttons ?? [], 0, 2, `${at} — الأزرار`, (x) => ({
            label: str(x.label, 40, `${at} — نص الزر`, true),
            url: url(x.url, `${at} — رابط الزر`, true),
            style: x.style === 'secondary' ? ('secondary' as const) : ('primary' as const),
            ...(x.guests_only === true ? { guests_only: true } : {}),
          })),
        }),
      };
    case 'rich_text': {
      const body = cleanHtml(String(d.body ?? ''));

      if (body === '') throw new BlockError(`${at} — النص: حقل مطلوب.`);
      if (body.length > 20000) throw new BlockError(`${at} — النص طويل جدًا.`);
      if (containsIban(body)) throw new BlockError(`${at} — النص: لا تضع رقم آيبان في محتوى الصفحة.`);

      return { type: 'rich_text', data: opt({ heading: heading(), body }) };
    }
    case 'cards':
      return {
        type: 'cards',
        data: opt({
          heading: heading(),
          items: list(d.items, 1, 12, `${at} — البطاقات`, (x) =>
            opt({ title: str(x.title, 100, `${at} — عنوان البطاقة`, true), body: str(x.body, 500, `${at} — نص البطاقة`), link_url: url(x.link_url, `${at} — رابط البطاقة`), link_label: str(x.link_label, 40, `${at} — نص الرابط`) }),
          ),
        }),
      };
    case 'steps':
      return {
        type: 'steps',
        data: opt({ heading: heading(), items: list(d.items, 1, 10, `${at} — الخطوات`, (x) => opt({ title: str(x.title, 100, `${at} — عنوان الخطوة`, true), body: str(x.body, 500, `${at} — نص الخطوة`) })) }),
      };
    case 'faq':
      return {
        type: 'faq',
        data: opt({ heading: heading(), items: list(d.items, 1, 20, `${at} — الأسئلة`, (x) => ({ question: str(x.question, 200, `${at} — السؤال`, true), answer: str(x.answer, 2000, `${at} — الجواب`, true) })) }),
      };
    case 'counters': {
      const metrics = (Array.isArray(d.metrics) ? d.metrics : []).filter((m): m is string => typeof m === 'string' && m in METRIC_LABELS);

      if (metrics.length === 0) throw new BlockError(`${at} — اختر مؤشرًا واحدًا على الأقل.`);

      return { type: 'counters', data: opt({ heading: heading(), metrics: [...new Set(metrics)] }) };
    }
    case 'divider':
      return { type: 'divider', data: {} };
    case 'initiatives': {
      const limit = Math.min(12, Math.max(1, Number.parseInt(String(d.limit ?? 3), 10) || 3));

      return { type: 'initiatives', data: opt({ heading: heading(), mode: d.mode === 'latest' ? ('latest' as const) : ('available' as const), limit }) };
    }
    case 'contact': {
      const phone = str(d.phone, 40, `${at} — الجوال`);

      return { type: 'contact', data: opt({ heading: heading(), phone, show_form: d.show_form === true }) };
    }
    default:
      throw new BlockError(`${at}: نوع غير معروف.`);
  }
}

export function normalizeBlocks(raw: unknown): Block[] {
  if (!Array.isArray(raw)) throw new BlockError('محتوى الصفحة غير صالح.');
  if (raw.length > MAX_BLOCKS) throw new BlockError(`الحد الأقصى ${MAX_BLOCKS} كتلة في الصفحة.`);

  const blocks = raw.map((b, i) => normalizeBlock(b, i + 1));

  if (JSON.stringify(blocks).length > MAX_BYTES) throw new BlockError('محتوى الصفحة كبير جدًا.');

  return blocks;
}
