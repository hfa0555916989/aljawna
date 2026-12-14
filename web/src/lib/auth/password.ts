import bcrypt from 'bcryptjs';

/** Laravel يكتب $2y$؛ bcryptjs يفهمه لكن نوحّده احتياطًا. */
function normalize(hash: string): string {
  return hash.startsWith('$2y$') ? `$2a$${hash.slice(4)}` : hash;
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, normalize(hash)).catch(() => false);
}

/** نكتب $2y$ ليبقى Laravel قادرًا على قراءة الحساب أثناء الانتقال. */
export async function hashPassword(plain: string): Promise<string> {
  const hash = await bcrypt.hash(plain, 12);

  return `$2y$${hash.slice(4)}`;
}

/** كلمة مرور وهمية ثابتة لتسوية زمن الاستجابة حين لا يوجد حساب. */
export const DUMMY_HASH = '$2y$12$C6UzMDM.H6dfI/f/IKcEeO5qZ3hD3cYV9o0YqjR2y1F8vS8y3p1pK';
