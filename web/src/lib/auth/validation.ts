import { normalizeSaudiPhone } from '../phone';

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export function toWesternDigits(value: string): string {
  return value.replace(/[٠-٩]/g, (digit) => String(AR_DIGITS.indexOf(digit)));
}

export type FieldErrors = Record<string, string>;

/** يطابق App\Rules\FullName: 4 كلمات على الأقل، كل كلمة حرفان فأكثر، عربي/لاتيني ومسافات فقط. */
export function validateFullName(value: string): string | null {
  const trimmed = value.trim();

  if (trimmed === '' || !/^[؀-ۿa-zA-Z\s]+$/u.test(trimmed)) {
    return 'يُسمح بالأحرف العربية أو اللاتينية والمسافات فقط في الاسم.';
  }

  const words = trimmed.split(/\s+/u).filter(Boolean);

  if (words.length < 4) {
    return 'اكتب اسمك كاملًا (أربع كلمات على الأقل).';
  }

  if (words.some((word) => [...word].length < 2)) {
    return 'كل كلمة في الاسم يجب أن تكون حرفين على الأقل.';
  }

  return null;
}

export const PHONE_INVALID = 'أدخل رقم جوال سعوديًا صحيحًا يبدأ بـ 05.';

export function validatePhone(value: string): string | null {
  return value.length <= 32 && normalizeSaudiPhone(value) !== null ? null : PHONE_INVALID;
}

export function validatePassword(password: string, phoneInput: string): string | null {
  if (password.length < 8) return 'كلمة المرور يجب ألا تقل عن 8 أحرف.';
  if (password.length > 255) return 'كلمة المرور طويلة جدًا.';

  const phone = normalizeSaudiPhone(phoneInput);

  if (password.trim() === phoneInput.trim() || (phone !== null && normalizeSaudiPhone(password) === phone)) {
    return 'كلمة المرور يجب ألا تساوي رقم الجوال.';
  }

  return null;
}

/** يطابق App\Support\AmountInput::normalize؛ يعيد "123.45" أو null. */
export function normalizeAmount(raw: string): string | null {
  const value = raw
    .replace(/[٠-٩]/g, (digit) => String(AR_DIGITS.indexOf(digit)))
    .replace(/٫/g, '.')
    .replace(/[٬,]/g, '')
    .replace(/\s+/gu, '');

  if (!/^\d{1,10}(\.\d{1,2})?$/.test(value)) {
    return null;
  }

  const [whole, fraction = ''] = value.split('.');
  const amount = `${whole.replace(/^0+(?=\d)/, '')}.${(fraction + '00').slice(0, 2)}`;

  return /^0+\.00$/.test(amount) ? null : amount;
}

/** يطابق App\Support\BankReference. */
export function normalizeBankReference(raw: string | null | undefined): string | null {
  const value = toWesternDigits(raw ?? '').replace(/\s+/gu, '').toUpperCase();

  return value === '' ? null : value;
}

export function isValidBankReference(raw: string | null | undefined): boolean {
  const value = normalizeBankReference(raw);

  return value === null || /^[A-Z0-9][A-Z0-9-]{0,63}$/.test(value);
}
