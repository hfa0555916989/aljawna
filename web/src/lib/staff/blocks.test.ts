import { describe, expect, it } from 'vitest';
import { BlockError, normalizeBlocks } from './blocks';

describe('normalizeBlocks', () => {
  it('ينظّف النص الغني ويحذف السكربت', () => {
    const [b] = normalizeBlocks([{ type: 'rich_text', data: { body: '<p>مرحبا</p><script>x()</script>' } }]);
    expect(b.type === 'rich_text' && b.data.body).toBe('<p>مرحبا</p>');
  });
  it('يرفض رابطًا خطرًا وآيبان ونوعًا مجهولًا وكتلًا كثيرة', () => {
    expect(() => normalizeBlocks([{ type: 'hero', data: { title: 'x', buttons: [{ label: 'a', url: 'javascript:alert(1)' }] } }])).toThrow(BlockError);
    expect(() => normalizeBlocks([{ type: 'faq', data: { items: [{ question: 'SA0380000000608010167519', answer: 'a' }] } }])).toThrow(BlockError);
    expect(() => normalizeBlocks([{ type: 'evil', data: {} }])).toThrow(BlockError);
    expect(() => normalizeBlocks(Array.from({ length: 31 }, () => ({ type: 'divider', data: {} })))).toThrow(BlockError);
  });
  it('يقبل رابطًا نسبيًا ويحدّ الحد الأقصى للبطاقات', () => {
    const [b] = normalizeBlocks([{ type: 'hero', data: { title: 'ع', buttons: [{ label: 'a', url: '/beneficiaries', style: 'secondary' }] } }]);
    expect(b.type === 'hero' && b.data.buttons?.[0].url).toBe('/beneficiaries');
    expect(() => normalizeBlocks([{ type: 'cards', data: { items: Array.from({ length: 13 }, () => ({ title: 't' })) } }])).toThrow(BlockError);
  });
});
