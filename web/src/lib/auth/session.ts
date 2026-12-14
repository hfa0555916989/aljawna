import { createHash, randomBytes } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { cache } from 'react';
import { query } from '../db';

export const SESSION_COOKIE = process.env.NODE_ENV === 'production' ? '__Host-ajawna_session' : 'ajawna_session';

const lifetimeMinutes = () => Number(process.env.SESSION_LIFETIME_MINUTES ?? 120) || 120;

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

export type SessionUser = { id: number; full_name: string; phone: string; role: 'user' | 'supervisor' | 'admin'; mustChangePassword: boolean };

export async function clientIp(): Promise<string> {
  const h = await headers();

  return (h.get('x-forwarded-for')?.split(',')[0] ?? h.get('x-real-ip') ?? '0.0.0.0').trim().slice(0, 45);
}

export async function createSession(userId: number, epoch: number): Promise<void> {
  const token = randomBytes(32).toString('base64url');
  const h = await headers();

  await query(
    `insert into web_sessions (id, user_id, epoch, ip, user_agent, expires_at)
     values ($1, $2, $3, $4, $5, now() + make_interval(mins => $6))`,
    [sha256(token), userId, epoch, await clientIp(), (h.get('user-agent') ?? '').slice(0, 500), lifetimeMinutes()],
  );

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: lifetimeMinutes() * 60,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;

  if (token) {
    await query('delete from web_sessions where id = $1', [sha256(token)]);
  }

  jar.delete(SESSION_COOKIE);
}

/** المستخدم الحالي، أو null. يُسقط الجلسة إن عُطّل الحساب أو تغيّر session_epoch. */
export const currentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;

  if (!token) {
    return null;
  }

  const [row] = await query<SessionUser & { epoch: number; session_epoch: number; is_active: boolean; must_change_password: boolean }>(
    `select u.id, u.full_name, u.phone, u.role, u.is_active, u.session_epoch, u.must_change_password, s.epoch
     from web_sessions s join users u on u.id = s.user_id
     where s.id = $1 and s.expires_at > now()`,
    [sha256(token)],
  );

  if (!row || !row.is_active || row.epoch !== row.session_epoch) {
    return null;
  }

  return { id: Number(row.id), full_name: row.full_name, phone: row.phone, role: row.role, mustChangePassword: row.must_change_password };
});
