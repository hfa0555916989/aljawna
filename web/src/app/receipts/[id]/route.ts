import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth/session';
import { query } from '@/lib/db';

/** يعرض الإيصال لصاحب الحوالة فقط (التصريح للمشرفين يبقى في لوحة الإدارة). */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();

  if (!user) return NextResponse.redirect(new URL('/login', _.url));
  if (!/^[1-9]\d{0,17}$/.test(id)) return new NextResponse('Not found', { status: 404 });

  const [file] = await query<{ content: Buffer; content_type: string; path: string }>(
    `select f.content, f.content_type, f.path from transfers t join receipt_files f on f.path = t.receipt_path
     where t.id = $1 and ($3 or t.user_id = $2)`,
    [id, user.id, user.role === 'admin'],
  );

  if (!file) return new NextResponse('Not found', { status: 404 });

  const isImage = file.content_type.startsWith('image/');

  return new NextResponse(new Uint8Array(file.content), {
    headers: {
      'Content-Type': file.content_type,
      'Content-Disposition': `${isImage ? 'inline' : 'attachment'}; filename="receipt-${id}.${file.path.split('.').pop()}"`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store, max-age=0',
      'Content-Security-Policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
      'Referrer-Policy': 'no-referrer',
    },
  });
}
