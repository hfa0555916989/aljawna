import { describe, expect, it } from 'vitest';
import { arabicDays, countdown, dualDate, firstName, formatMoney, groupIban, progressPercentage } from './format';
import { normalizeSaudiPhone } from './phone';
import { cleanHtml, isSafeLink } from './sanitize';

describe('formatMoney', () => {
  it('يطابق Money::format', () => {
    expect(formatMoney('50000.00')).toBe('50,000 ر.س');
    expect(formatMoney('1250.50')).toBe('1,250.50 ر.س');
    expect(formatMoney('0')).toBe('0 ر.س');
    expect(formatMoney('-1234.00')).toBe('-1,234 ر.س');
  });
});

describe('progressPercentage', () => {
  it('يقرّب للأدنى ولا يتجاوز 100', () => {
    expect(progressPercentage('99.99', '100.00')).toBe(99);
    expect(progressPercentage('100.00', '100.00')).toBe(100);
    expect(progressPercentage('250', '100')).toBe(100);
    expect(progressPercentage('0', '100')).toBe(0);
    expect(progressPercentage('10', '0')).toBe(0);
  });
});

describe('تواريخ', () => {
  it('يعرض هجري وميلادي ويوم الأسبوع', () => {
    const dual = dualDate('2026-03-20');
    expect(dual?.gregorian).toContain('2026');
    expect(dual?.hijri).toContain('1447');
    expect(dual?.weekday).toBe('الجمعة');
  });

  it('العدّ التنازلي', () => {
    const now = new Date('2026-03-10T09:00:00+03:00');
    expect(countdown('2026-03-20', now)).toBe('المتبقي: 10 أيام');
    expect(countdown('2026-03-10', now)).toBe('الموعد اليوم');
    expect(countdown('2026-03-09', now)).toBe('انتهى الموعد');
    expect(countdown('2026-03-11', now)).toBe('المتبقي: يوم واحد');
    expect(countdown('2026-03-12', now)).toBe('المتبقي: يومان');
  });

  it('جموع الأيام', () => {
    expect(arabicDays(11)).toBe('11 يومًا');
    expect(arabicDays(100)).toBe('100 يوم');
    expect(arabicDays(103)).toBe('103 أيام');
  });
});

describe('متفرقات', () => {
  it('الآيبان والاسم الأول', () => {
    expect(groupIban('SA0380000000608010167519')).toBe('SA03 8000 0000 6080 1016 7519');
    expect(firstName('  محمد   بن علي ')).toBe('محمد');
  });

  it('الجوال السعودي', () => {
    expect(normalizeSaudiPhone('0501234567')).toBe('+966501234567');
    expect(normalizeSaudiPhone('+966 50 123 4567')).toBe('+966501234567');
    expect(normalizeSaudiPhone('٠٥٠١٢٣٤٥٦٧')).toBe('+966501234567');
    expect(normalizeSaudiPhone('12345')).toBeNull();
  });

  it('تنظيف HTML بقائمة سماح صارمة', () => {
    const dirty = '<p onclick="x()" style="color:red">نص <script>alert(1)</script><a href="javascript:alert(1)">س</a><a href="https://a.com" target="_blank">ص</a><img src=x></p>';
    const clean = cleanHtml(dirty);
    expect(clean).not.toMatch(/script|onclick|style|javascript:|<img|target=/);
    expect(clean).toContain('rel="nofollow noopener noreferrer"');
    expect(clean).toContain('href="https://a.com"');
  });

  it('الروابط الآمنة', () => {
    expect(isSafeLink('/beneficiaries')).toBe(true);
    expect(isSafeLink('//evil.com')).toBe(false);
    expect(isSafeLink('javascript:alert(1)')).toBe(false);
    expect(isSafeLink('https://example.com/a')).toBe(true);
    expect(isSafeLink('tel:+966501234567')).toBe(true);
  });
});
