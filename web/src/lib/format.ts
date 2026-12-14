export const TIMEZONE = 'Asia/Riyadh';
export const CURRENCY = 'ر.س';

/** يطابق App\Support\Money::format: "50,000 ر.س" أو "1,250.50 ر.س" دون المرور بـ float. */
export function formatMoney(amount: string | number): string {
  const normalized = toFixed2(String(amount));
  const negative = normalized.startsWith('-');
  const [whole, fraction] = normalized.replace('-', '').split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  return `${negative ? '-' : ''}${grouped}${fraction === '00' ? '' : `.${fraction}`} ${CURRENCY}`;
}

function toFixed2(value: string): string {
  const match = /^(-?)(\d*)(?:\.(\d*))?$/.exec(value.trim());

  if (!match) {
    return '0.00';
  }

  const [, sign, whole, fraction = ''] = match;

  return `${sign}${whole === '' ? '0' : whole}.${(fraction + '00').slice(0, 2)}`;
}

/** كل المبالغ بالهللات كأعداد صحيحة (BigInt) لتفادي أخطاء الفاصلة العائمة. */
function toCents(value: string): bigint {
  return BigInt(toFixed2(value).replace('.', ''));
}

/** يطابق App\Support\ProgressPercentage::of: تقريب للأدنى، سقف 100. */
export function progressPercentage(collected: string, target: string): number {
  const collectedCents = toCents(collected);
  const targetCents = toCents(target);

  if (targetCents <= 0n || collectedCents <= 0n) {
    return 0;
  }

  const percentage = (collectedCents * 100n) / targetCents;

  return Number(percentage > 100n ? 100n : percentage);
}

/** يطابق App\Support\SaudiIban::grouped. */
export function groupIban(iban: string): string {
  return (iban.replace(/\s+/g, '').toUpperCase().match(/.{1,4}/g) ?? []).join(' ');
}

const hijriFormatter = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: TIMEZONE,
});
const gregorianFormatter = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: TIMEZONE,
});
const weekdayFormatter = new Intl.DateTimeFormat('ar-SA', { weekday: 'long', timeZone: TIMEZONE });

/** تاريخ "YYYY-MM-DD" كلحظة ثابتة عند ظهر الرياض، فلا يتزحزح اليوم بين المناطق. */
function toInstant(date: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);

  if (!match) {
    return null;
  }

  const instant = new Date(`${match[1]}-${match[2]}-${match[3]}T12:00:00+03:00`);

  return Number.isNaN(instant.getTime()) ? null : instant;
}

export type DualDate = { hijri: string; gregorian: string; weekday: string };

export function dualDate(date: string | null | undefined): DualDate | null {
  const instant = date ? toInstant(date) : null;

  if (!instant) {
    return null;
  }

  return {
    hijri: hijriFormatter.format(instant),
    gregorian: `${gregorianFormatter.format(instant)}م`,
    weekday: weekdayFormatter.format(instant),
  };
}

/** عدد الأيام من اليوم (بتوقيت الرياض) إلى التاريخ؛ سالب إن مضى. */
export function daysUntil(date: string, now: Date = new Date()): number | null {
  const target = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);

  if (!target) {
    return null;
  }

  const today = new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE }).format(now); // YYYY-MM-DD
  const dayMs = 86_400_000;
  const toUtcDay = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d);
  const [ty, tm, td] = today.split('-').map(Number);

  return Math.round((toUtcDay(Number(target[1]), Number(target[2]), Number(target[3])) - toUtcDay(ty, tm, td)) / dayMs);
}

/** lang/ar/dates.php: 'لا أيام|يوم واحد|يومان|:count أيام|:count يومًا|:count يوم' */
export function arabicDays(count: number): string {
  if (count === 0) return 'لا أيام';
  if (count === 1) return 'يوم واحد';
  if (count === 2) return 'يومان';

  const mod100 = count % 100;

  if (mod100 >= 3 && mod100 <= 10) return `${count} أيام`;
  if (mod100 >= 11) return `${count} يومًا`;

  return `${count} يوم`;
}

export function countdown(date: string | null | undefined, now: Date = new Date()): string | null {
  const days = date ? daysUntil(date, now) : null;

  if (days === null) {
    return null;
  }

  if (days < 0) return 'انتهى الموعد';
  if (days === 0) return 'الموعد اليوم';

  return `المتبقي: ${arabicDays(days)}`;
}

const relativeFormatter = new Intl.RelativeTimeFormat('ar', { numeric: 'auto' });

export function timeAgo(date: Date, now: Date = new Date()): string {
  const seconds = Math.round((date.getTime() - now.getTime()) / 1000);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31_536_000],
    ['month', 2_592_000],
    ['week', 604_800],
    ['day', 86_400],
    ['hour', 3600],
    ['minute', 60],
  ];

  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) {
      return relativeFormatter.format(Math.trunc(seconds / size), unit);
    }
  }

  return relativeFormatter.format(seconds, 'second');
}

/** الاسم الأول فقط (User::firstName). */
export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? '';
}
