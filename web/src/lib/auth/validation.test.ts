import { describe, expect, it } from 'vitest';
import { isValidBankReference, normalizeAmount, normalizeBankReference, validateFullName, validatePassword, validatePhone } from './validation';
import { verifyPassword, hashPassword } from './password';

describe('validation', () => {
  it('الاسم الكامل أربع كلمات', () => {
    expect(validateFullName('محمد علي')).not.toBeNull();
    expect(validateFullName('محمد بن علي العتيبي')).toBeNull();
    expect(validateFullName('محمد 1 علي العتيبي')).not.toBeNull();
    expect(validateFullName('محمد ب علي العتيبي')).not.toBeNull();
  });

  it('الجوال وكلمة المرور', () => {
    expect(validatePhone('0555123456')).toBeNull();
    expect(validatePhone('123')).not.toBeNull();
    expect(validatePassword('short', '0555123456')).not.toBeNull();
    expect(validatePassword('0555123456', '0555123456')).not.toBeNull();
    expect(validatePassword('+966555123456', '0555123456')).not.toBeNull();
    expect(validatePassword('Secret1234', '0555123456')).toBeNull();
  });

  it('المبلغ يطابق AmountInput', () => {
    expect(normalizeAmount('٥٠٠')).toBe('500.00');
    expect(normalizeAmount('1,250.5')).toBe('1250.50');
    expect(normalizeAmount('1٬250٫75')).toBe('1250.75');
    expect(normalizeAmount('0')).toBeNull();
    expect(normalizeAmount('0.00')).toBeNull();
    expect(normalizeAmount('12.345')).toBeNull();
    expect(normalizeAmount('abc')).toBeNull();
    expect(normalizeAmount('12345678901')).toBeNull();
  });

  it('رقم العملية', () => {
    expect(normalizeBankReference(' ab 123 ')).toBe('AB123');
    expect(isValidBankReference('')).toBe(true);
    expect(isValidBankReference('AB-123')).toBe(true);
    expect(isValidBankReference('-AB')).toBe(false);
    expect(isValidBankReference('ع123')).toBe(false);
  });
});

describe('password', () => {
  it('يقبل تجزئة Laravel ($2y$) ويكتب تجزئة يقبلها Laravel', async () => {
    const hash = await hashPassword('Secret1234');
    expect(hash.startsWith('$2y$12$')).toBe(true);
    expect(await verifyPassword('Secret1234', hash)).toBe(true);
    expect(await verifyPassword('wrong', hash)).toBe(false);
  });
});
