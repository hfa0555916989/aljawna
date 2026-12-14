const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩';

function toWesternDigits(value: string): string {
  return value.replace(/[٠-٩]/g, (digit) => String(ARABIC_INDIC.indexOf(digit)));
}

/** يطابق App\Support\SaudiPhone::normalize: يعيد +9665XXXXXXXX أو null. */
export function normalizeSaudiPhone(raw: string | null | undefined): string | null {
  if (!raw) {
    return null;
  }

  const western = toWesternDigits(raw);
  const hasLeadingPlus = western.trimStart().startsWith('+');
  const digits = western.replace(/\D/g, '');

  if (digits === '') {
    return null;
  }

  let local: string | null = null;

  if (hasLeadingPlus && digits.startsWith('966')) {
    local = digits.slice(3);
  } else if (!hasLeadingPlus && digits.startsWith('00966')) {
    local = digits.slice(5);
  } else if (!hasLeadingPlus && digits.startsWith('0') && !digits.startsWith('00')) {
    local = digits.slice(1);
  }

  return local !== null && /^5\d{8}$/.test(local) ? `+966${local}` : null;
}
