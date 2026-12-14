import { describe, expect, it } from 'vitest';
import { containsIban, isValidAccountNumber, isValidSaudiIban, normalizeIban } from './bank';

describe('bank', () => {
  it('يقبل آيبان سعوديًا صحيحًا ويرفض خطأ المجموع', () => {
    expect(isValidSaudiIban('SA0380000000608010167519')).toBe(true);
    expect(isValidSaudiIban('SA0380000000608010167518')).toBe(false);
    expect(isValidSaudiIban('GB82WEST12345698765432')).toBe(false);
  });
  it('يحوّل الأرقام العربية والمسافات', () => {
    expect(normalizeIban('sa٠٣ 8000 0000 6080 1016 7519')).toBe('SA0380000000608010167519');
  });
  it('رقم الحساب أرقام فقط حتى 30', () => {
    expect(isValidAccountNumber('١٢٣ ٤٥')).toBe(true);
    expect(isValidAccountNumber('12a')).toBe(false);
    expect(isValidAccountNumber('1'.repeat(31))).toBe(false);
  });
  it('يكشف آيبان داخل نص', () => {
    expect(containsIban('أحمد SA0380000000608010167519')).toBe(true);
    expect(containsIban('أحمد')).toBe(false);
  });
});
