/** Cloudflare Turnstile: معطّل ما لم يُضبط TURNSTILE_SECRET_KEY (كما في Laravel). */
export function turnstileSiteKey(): string | null {
  if (process.env.TURNSTILE_ENABLED === 'false') return null;

  return process.env.TURNSTILE_SITE_KEY && process.env.TURNSTILE_SECRET_KEY ? process.env.TURNSTILE_SITE_KEY : null;
}

export async function verifyTurnstile(token: string, ip: string): Promise<boolean> {
  if (turnstileSiteKey() === null) {
    return true;
  }

  if (token === '') {
    return false;
  }

  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY ?? '', response: token, remoteip: ip }),
      signal: AbortSignal.timeout(5000),
    });

    return ((await response.json()) as { success?: boolean }).success === true;
  } catch {
    return false;
  }
}
