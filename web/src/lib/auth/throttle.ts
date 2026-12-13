import { NOW_RIYADH, query } from '../db';

const num = (name: string, fallback: number) => Number(process.env[name] ?? fallback) || fallback;

const MAX_ATTEMPTS = () => num('LOGIN_MAX_ATTEMPTS', 5);
const DECAY_MINUTES = () => num('LOGIN_DECAY_MINUTES', 15);
const LOCKOUT_MINUTES = () => num('LOGIN_LOCKOUT_MINUTES', 15);

/**
 * قفل الدخول من سجل login_attempts نفسه (لا كاش خارجي): إن بلغت محاولات الفشل الحد
 * خلال نافذة الزمن للرقم أو للـ IP، يُقفل حتى مضيّ مدة القفل من آخر فشل.
 * مبسّط عن Laravel (الذي يضاعف مدة القفل مع التكرار) وأشدّ منه في عدم احتساب المحاولات أثناء القفل.
 */
export async function lockedSeconds(phone: string, ip: string): Promise<number> {
  const rows = await query<{ seconds: string | null }>(
    `select max(x.seconds) as seconds from (
       select extract(epoch from (max(created_at) + make_interval(mins => $3)) - ${NOW_RIYADH})::int as seconds
       from login_attempts
       where succeeded = false and phone = $1 and created_at > ${NOW_RIYADH} - make_interval(mins => $4)
       having count(*) >= $5
       union all
       select extract(epoch from (max(created_at) + make_interval(mins => $3)) - ${NOW_RIYADH})::int
       from login_attempts
       where succeeded = false and ip = $2 and created_at > ${NOW_RIYADH} - make_interval(mins => $4)
       having count(*) >= $5
     ) x`,
    [phone, ip, LOCKOUT_MINUTES(), DECAY_MINUTES(), MAX_ATTEMPTS()],
  );

  return Math.max(0, Number(rows[0]?.seconds ?? 0));
}

export async function recordAttempt(phone: string, ip: string, succeeded: boolean): Promise<void> {
  await query('insert into login_attempts (phone, ip, succeeded, created_at) values ($1, $2, $3, ' + NOW_RIYADH + ')', [
    phone.slice(0, 32),
    ip.slice(0, 45),
    succeeded,
  ]);
}

/** تسجيل أكثر من N حسابات من IP واحد في الساعة (REGISTER_MAX_PER_IP_PER_HOUR). */
export async function registrationsBlocked(ip: string): Promise<number> {
  const max = num('REGISTER_MAX_PER_IP_PER_HOUR', 5);
  const rows = await query<{ n: string; wait: string | null }>(
    `select count(*) as n, extract(epoch from (min(created_at) + interval '1 hour') - ${NOW_RIYADH})::int as wait
     from users where registered_ip = $1 and created_at > ${NOW_RIYADH} - interval '1 hour'`,
    [ip],
  );

  return Number(rows[0]?.n ?? 0) >= max ? Math.max(60, Number(rows[0]?.wait ?? 3600)) : 0;
}
