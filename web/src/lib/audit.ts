import { NOW_RIYADH, type Tx } from './db';
import { clientIp } from './auth/session';

/** سجل التدقيق (append-only في القاعدة): من فعل ماذا، دون بيانات الحساب البنكي الكاملة. */
export async function audit(tx: Tx, actorId: number, action: string, subject: { type: 'beneficiary' | 'transfer' | 'user' | 'page'; id: number | string }, meta: Record<string, unknown> = {}) {
  const ip = await clientIp();
  const morph = { beneficiary: 'App\\Models\\Beneficiary', transfer: 'App\\Models\\Transfer', user: 'App\\Models\\User', page: 'App\\Models\\Page' }[subject.type];

  await tx.query(
    `insert into audit_logs (actor_id, action, subject_type, subject_id, meta, ip, created_at) values ($1, $2, $3, $4, $5, $6, ${NOW_RIYADH})`,
    [actorId, action, morph, subject.id, JSON.stringify(meta), ip],
  );
}
