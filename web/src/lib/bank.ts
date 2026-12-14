const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

function latinDigits(raw: string): string {
  return raw.replace(/[٠-٩]/gu, (d) => String(AR_DIGITS.indexOf(d)));
}

export function normalizeIban(raw: string): string {
  return latinDigits(raw).replace(/\s+/gu, '').toUpperCase();
}

export function normalizeAccountNumber(raw: string): string {
  return latinDigits(raw).replace(/\s+/gu, '');
}

function mod97(value: string): number {
  let remainder = 0;

  for (const ch of value) {
    const digits = /[A-Z]/.test(ch) ? String(ch.charCodeAt(0) - 55) : ch;

    for (const d of digits) remainder = (remainder * 10 + Number(d)) % 97;
  }

  return remainder;
}

export function isValidSaudiIban(raw: string): boolean {
  const iban = normalizeIban(raw);

  return /^SA\d{22}$/.test(iban) && mod97(iban.slice(4) + iban.slice(0, 4)) === 1;
}

export const isValidAccountNumber = (raw: string) => /^\d{1,30}$/.test(normalizeAccountNumber(raw));

/** الاسم الظاهر أو صاحب الحساب لا يجوز أن يحمل آيبان كاملًا. */
export const containsIban = (raw: string) => /SA\d{22}/.test(normalizeIban(raw));
