import { notFound, redirect } from 'next/navigation';
import { currentUser, type SessionUser } from '../auth/session';

/**
 * لوحة الإدارة للمدير فقط في هذه المرحلة. غير المسجَّل يُحوَّل للدخول، وغير المخوَّل يحصل على 404 فلا تُكشف اللوحة.
 * من عليه تغيير كلمة مرور مؤقتة لا يصل لأي صفحة أو إجراء قبل تغييرها.
 */
export async function requireAdmin(options: { allowPasswordChange?: boolean } = {}): Promise<SessionUser> {
  const user = await currentUser();

  if (!user) redirect('/staff-login');
  if (user.role !== 'admin') notFound();
  if (user.mustChangePassword && !options.allowPasswordChange) redirect('/admin/password');

  return user;
}
