'use client';

import { useActionState, useState } from 'react';
import { METRIC_LABELS } from '@/lib/blocks';
import { saveMenusAction, savePageAction, type MenuState, type PageState } from '@/lib/staff/content';

type Item = Record<string, string>;
type BlockData = Record<string, unknown>;
type B = { type: string; data: BlockData };

const input = 'mt-1 block w-full min-h-11 rounded-[10px] border border-line bg-surface px-3 py-2 text-base text-ink focus:border-pri focus:outline-none focus-visible:ring-2 focus-visible:ring-pri/40';
const btn = 'min-h-11 rounded-[10px] border border-pri px-3 text-sm font-semibold text-pri hover:bg-brass-soft';
const primary = 'min-h-11 rounded-[10px] bg-pri px-4 py-2 text-base font-semibold text-pri-ink hover:opacity-90 disabled:opacity-60';

const TYPES: [string, string][] = [
  ['hero', 'بطل الصفحة (عنوان كبير)'], ['rich_text', 'نص'], ['cards', 'بطاقات'], ['steps', 'خطوات'], ['faq', 'أسئلة شائعة'],
  ['counters', 'إحصائيات'], ['initiatives', 'مبادرات'], ['contact', 'تواصل'], ['divider', 'فاصل'],
];
const LABEL = Object.fromEntries(TYPES);

const ITEM_FIELDS: Record<string, [string, string, boolean][]> = {
  cards: [['title', 'العنوان', false], ['body', 'النص', true], ['link_url', 'الرابط (اختياري)', false], ['link_label', 'نص الرابط', false]],
  steps: [['title', 'العنوان', false], ['body', 'النص', true]],
  faq: [['question', 'السؤال', false], ['answer', 'الجواب', true]],
  buttons: [['label', 'نص الزر', false], ['url', 'الرابط (مثل /beneficiaries)', false]],
};

function Text({ label, value, onChange, area = false }: { label: string; value: string; onChange: (v: string) => void; area?: boolean }) {
  return (
    <label className="block text-sm font-medium text-ink">
      {label}
      {area ? <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={4} className={input} /> : <input value={value} onChange={(e) => onChange(e.target.value)} className={input} />}
    </label>
  );
}

function Items({ kind, items, onChange }: { kind: string; items: Item[]; onChange: (v: Item[]) => void }) {
  const fields = ITEM_FIELDS[kind];
  const set = (i: number, k: string, v: string) => onChange(items.map((it, j) => (j === i ? { ...it, [k]: v } : it)));

  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <fieldset key={i} className="rounded-[10px] border border-line p-3">
          <legend className="px-1 text-xs text-muted">عنصر {i + 1}</legend>
          {fields.map(([k, l, area]) => <Text key={k} label={l} area={area} value={it[k] ?? ''} onChange={(v) => set(i, k, v)} />)}
          <button type="button" className={`${btn} mt-2`} onClick={() => onChange(items.filter((_, j) => j !== i))}>حذف العنصر</button>
        </fieldset>
      ))}
      <button type="button" className={btn} onClick={() => onChange([...items, {}])}>+ إضافة عنصر</button>
    </div>
  );
}

function BlockFields({ b, set }: { b: B; set: (d: BlockData) => void }) {
  const d = b.data;
  const s = (k: string) => String(d[k] ?? '');
  const up = (k: string, v: unknown) => set({ ...d, [k]: v });
  const heading = <Text label="العنوان (اختياري)" value={s('heading')} onChange={(v) => up('heading', v)} />;

  switch (b.type) {
    case 'hero':
      return (
        <div className="space-y-3">
          <Text label="العنوان" value={s('title')} onChange={(v) => up('title', v)} />
          <Text label="النص التعريفي" area value={s('lead')} onChange={(v) => up('lead', v)} />
          <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={d.show_counters === true} onChange={(e) => up('show_counters', e.target.checked)} /> إظهار عدّادات المبادرات</label>
          <p className="text-sm font-medium">الأزرار (حتى 2)</p>
          <Items kind="buttons" items={((d.buttons as Item[]) ?? [])} onChange={(v) => up('buttons', v.slice(0, 2))} />
        </div>
      );
    case 'rich_text':
      return <div className="space-y-3">{heading}<Text label="النص (يُسمح بوسوم HTML بسيطة: p, strong, em, ul, ol, li, h2, h3, a, br)" area value={s('body')} onChange={(v) => up('body', v)} /></div>;
    case 'cards': case 'steps': case 'faq':
      return <div className="space-y-3">{heading}<Items kind={b.type} items={((d.items as Item[]) ?? [])} onChange={(v) => up('items', v)} /></div>;
    case 'counters': {
      const metrics = (d.metrics as string[]) ?? [];

      return (
        <div className="space-y-2">{heading}
          {Object.entries(METRIC_LABELS).map(([k, l]) => (
            <label key={k} className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={metrics.includes(k)} onChange={(e) => up('metrics', e.target.checked ? [...metrics, k] : metrics.filter((m) => m !== k))} /> {l}</label>
          ))}
        </div>
      );
    }
    case 'initiatives':
      return (
        <div className="space-y-3">{heading}
          <label className="block text-sm font-medium">النوع
            <select className={input} value={s('mode') || 'available'} onChange={(e) => up('mode', e.target.value)}><option value="available">المتاحة</option><option value="latest">الأحدث</option></select>
          </label>
          <Text label="العدد (1–12)" value={s('limit') || '3'} onChange={(v) => up('limit', v)} />
        </div>
      );
    case 'contact':
      return (
        <div className="space-y-3">{heading}<Text label="رقم الجوال (اختياري)" value={s('phone')} onChange={(v) => up('phone', v)} />
          <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={d.show_form === true} onChange={(e) => up('show_form', e.target.checked)} /> إظهار نموذج التواصل</label>
        </div>
      );
    default:
      return <p className="text-sm text-muted">لا خيارات لهذه الكتلة.</p>;
  }
}

export function PageEditor({ page }: { page?: { id: string; title: string; slug: string; seo: string; isSystem: boolean; status: string; blocks: B[] } }) {
  const [state, action, pending] = useActionState<PageState, FormData>(savePageAction, {});
  const [blocks, setBlocks] = useState<B[]>(page?.blocks ?? []);
  const [add, setAdd] = useState('rich_text');
  const move = (i: number, d: number) => setBlocks((bs) => { const n = [...bs]; const j = i + d; if (j < 0 || j >= n.length) return bs; [n[i], n[j]] = [n[j], n[i]]; return n; });

  return (
    <form action={action} className="space-y-6">
      {page && <input type="hidden" name="id" value={page.id} />}
      <input type="hidden" name="blocks" value={JSON.stringify(blocks)} />
      {state.error && <p role="alert" className="rounded-[10px] border border-bad px-3 py-2 text-sm text-bad">{state.error}</p>}
      {state.saved && <p role="status" className="rounded-[10px] border border-line px-3 py-2 text-sm text-ok">تم الحفظ.</p>}
      <div className="grid gap-4 rounded-[14px] border border-line bg-surface p-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">العنوان<input name="title" defaultValue={page?.title} className={input} /></label>
        <label className="block text-sm font-medium">الرابط (إنجليزي: about-us)
          <input name="slug" defaultValue={page?.slug} dir="ltr" readOnly={!!page} className={`${input} text-start`} />
        </label>
        <label className="block text-sm font-medium sm:col-span-2">وصف محركات البحث (اختياري)<input name="seo_description" defaultValue={page?.seo} className={input} /></label>
      </div>
      <ol className="space-y-4">
        {blocks.map((b, i) => (
          <li key={i} className="rounded-[14px] border border-line bg-surface p-4">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <strong className="text-sm">{i + 1}. {LABEL[b.type] ?? b.type}</strong>
              <span className="ms-auto flex gap-2">
                <button type="button" className={btn} onClick={() => move(i, -1)} aria-label="للأعلى">↑</button>
                <button type="button" className={btn} onClick={() => move(i, 1)} aria-label="للأسفل">↓</button>
                <button type="button" className={btn} onClick={() => setBlocks(blocks.filter((_, j) => j !== i))}>حذف</button>
              </span>
            </div>
            <BlockFields b={b} set={(data) => setBlocks(blocks.map((x, j) => (j === i ? { ...x, data } : x)))} />
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center gap-2">
        <select value={add} onChange={(e) => setAdd(e.target.value)} className={`${input} !mt-0 max-w-xs`} aria-label="نوع الكتلة">{TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <button type="button" className={btn} onClick={() => setBlocks([...blocks, { type: add, data: {} }])}>+ إضافة كتلة</button>
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="submit" name="intent" value="draft" disabled={pending} className={btn}>حفظ كمسودة</button>
        <button type="submit" name="intent" value="publish" disabled={pending} className={primary}>{page?.status === 'published' ? 'حفظ ونشر التعديلات' : 'حفظ ونشر'}</button>
      </div>
    </form>
  );
}

type Link = { label: string; url: string };

export function MenuEditor({ header, footer }: { header: Link[]; footer: Link[] }) {
  const [state, action, pending] = useActionState<MenuState, FormData>(saveMenusAction, {});
  const [lists, setLists] = useState<Record<string, Link[]>>({ header, footer });
  const titles: Record<string, string> = { header: 'قائمة الرأس', footer: 'قائمة التذييل' };
  const set = (loc: string, i: number, k: keyof Link, v: string) => setLists({ ...lists, [loc]: lists[loc].map((l, j) => (j === i ? { ...l, [k]: v } : l)) });

  return (
    <form action={action} className="space-y-6">
      {state.error && <p role="alert" className="rounded-[10px] border border-bad px-3 py-2 text-sm text-bad">{state.error}</p>}
      {state.saved && <p role="status" className="text-sm text-ok">تم الحفظ.</p>}
      {Object.keys(titles).map((loc) => (
        <fieldset key={loc} className="rounded-[14px] border border-line bg-surface p-4">
          <legend className="px-1 font-semibold">{titles[loc]}</legend>
          {lists[loc].map((l, i) => (
            <div key={i} className="mb-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
              <input name={`${loc}_label`} value={l.label} onChange={(e) => set(loc, i, 'label', e.target.value)} placeholder="النص" aria-label="النص" className={input} />
              <input name={`${loc}_url`} value={l.url} onChange={(e) => set(loc, i, 'url', e.target.value)} placeholder="/about-us" dir="ltr" aria-label="الرابط" className={`${input} text-start`} />
              <button type="button" className={btn} onClick={() => setLists({ ...lists, [loc]: lists[loc].filter((_, j) => j !== i) })}>حذف</button>
            </div>
          ))}
          {lists[loc].length < 8 && <button type="button" className={btn} onClick={() => setLists({ ...lists, [loc]: [...lists[loc], { label: '', url: '' }] })}>+ إضافة رابط</button>}
        </fieldset>
      ))}
      <button type="submit" disabled={pending} className={primary}>حفظ القوائم</button>
    </form>
  );
}
