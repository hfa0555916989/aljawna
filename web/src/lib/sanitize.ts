import sanitizeHtml from 'sanitize-html';

/**
 * يطابق قائمة السماح في App\Support\SafeHtml: بلا style ولا class ولا أحداث،
 * وروابط http وhttps وtel والمسارات النسبية فقط مع rel آمنة.
 */
const ALLOWED_TAGS = ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'h2', 'h3', 'ul', 'ol', 'li', 'blockquote', 'a'];

export function cleanHtml(html: string): string {
  return sanitizeHtml(html.slice(0, 50_000), {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: { a: ['href', 'rel'] },
    allowedSchemes: ['http', 'https', 'tel'],
    allowProtocolRelative: false,
    // الوسوم الحاوية غير المسموحة تُفكّ ويبقى نصها (div, span...)، أما script/style فتُحذف بمحتواها.
    disallowedTagsMode: 'discard',
    transformTags: {
      a: (tagName, attribs) => ({ tagName, attribs: { ...attribs, rel: 'nofollow noopener noreferrer' } }),
    },
  }).trim();
}

export function isExternal(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

/** يطابق App\Support\SafeLink::isAllowed للروابط المخزنة في الكتل والقوائم. */
export function isSafeLink(url: string): boolean {
  if (url === '' || url.length > 500 || /[\s\x00-\x1F\x7F\\"'<>`]/.test(url)) {
    return false;
  }

  if (url.startsWith('/')) {
    return /^\/(?!\/)[A-Za-z0-9\-._~/?#=&%+]*$/.test(url);
  }

  if (/^tel:\+?\d[\d-]{2,19}$/i.test(url)) {
    return true;
  }

  try {
    const parsed = new URL(url);

    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.hostname !== '';
  } catch {
    return false;
  }
}
