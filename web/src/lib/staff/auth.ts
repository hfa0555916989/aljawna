import { notFound, redirect } from 'next/navigation';
import { currentUser, type SessionUser } from '../auth/session';

/** لوحة الإدارة للمدير فقط في هذه المرحلة. غير المسجَّل يُحوَّل للدخول، وغير المخوَّل يحصل على 404 فلا تُكشف اللوحة. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await currentUser();

  if (!user) redirect('/staff-login');
  if (user.role !== 'admin') notFound();

  return user;
}
