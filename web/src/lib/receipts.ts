import { randomBytes } from 'node:crypto';
import sharp from 'sharp';

export const MAX_RECEIPT_BYTES = 4_000_000; // حدّ Vercel لجسم الطلب 4.5MB (كان 5MB في Laravel)
export const MAX_PIXELS = Number(process.env.RECEIPT_MAX_PIXELS ?? 20_000_000) || 20_000_000;

export type ReceiptKind = 'image/jpeg' | 'image/png' | 'application/pdf';
const EXT: Record<ReceiptKind, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'application/pdf': 'pdf' };
const BY_EXT: Record<string, ReceiptKind> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', pdf: 'application/pdf' };

export function detectKind(bytes: Buffer): ReceiptKind | null {
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'image/jpeg';
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (bytes.subarray(0, 5).toString('latin1') === '%PDF-') return 'application/pdf';

  return null;
}

export type PreparedReceipt = { path: string; contentType: ReceiptKind; content: Buffer; hash: string };

/**
 * يتحقق من الملف ويجهّزه للحفظ (يطابق ReceiptFile + ReceiptStorage): النوع الفعلي يطابق الامتداد،
 * حدّ الأبعاد، وإعادة ترميز الصور (تُسقط أي حمولة مخفية وتطبّق اتجاه EXIF). يعيد رسالة خطأ بالعربية عند الرفض.
 */
export async function prepareReceipt(file: File | null): Promise<PreparedReceipt | string> {
  if (!file || file.size === 0) return 'أرفق إيصال الحوالة.';
  if (file.size > MAX_RECEIPT_BYTES) return 'حجم الإيصال يجب ألا يتجاوز 4 ميجابايت.';

  const original = Buffer.from(await file.arrayBuffer());
  const kind = detectKind(original);
  const declared = BY_EXT[(file.name.split('.').pop() ?? '').toLowerCase()];
  const typeError = 'الإيصال يجب أن يكون صورة JPG أو PNG أو ملف PDF فعليًا، وأن يطابق امتداده نوعه.';

  if (!kind || !declared || kind !== declared) return typeError;

  let content = original;

  if (kind !== 'application/pdf') {
    try {
      const meta = await sharp(original, { limitInputPixels: false }).metadata();

      if (!meta.width || !meta.height) return typeError;
      if (meta.width * meta.height > MAX_PIXELS) return 'أبعاد صورة الإيصال كبيرة جدًا. صغّرها أو أرسل لقطة شاشة للإيصال.';

      const pipeline = sharp(original).rotate();
      content = kind === 'image/png' ? await pipeline.png({ compressionLevel: 6 }).toBuffer() : await pipeline.jpeg({ quality: 90, progressive: true }).toBuffer();
    } catch {
      return 'تعذّرت قراءة صورة الإيصال. جرّب صورة أخرى.';
    }
  }

  const { createHash } = await import('node:crypto');

  return {
    path: `${randomBytes(30).toString('base64url').replace(/[-_]/g, 'x').slice(0, 40)}.${EXT[kind]}`,
    contentType: kind,
    content,
    hash: createHash('sha256').update(original).digest('hex'),
  };
}
