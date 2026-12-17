// Cloudflare Turnstile check for the anonymous publish step (D67).
// Without TURNSTILE_SECRET_KEY (local dev) the check is skipped, like e-mail without Resend.

export const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export interface TurnstileEnv {
  TURNSTILE_SECRET_KEY?: string;
  /** Test only: siteverify URL (default Cloudflare). */
  TURNSTILE_VERIFY_URL?: string;
}

export function turnstileConfigured(env: TurnstileEnv): boolean {
  return Boolean(env.TURNSTILE_SECRET_KEY);
}

/**
 * True only when siteverify answers success for this token. A missing token, a network error
 * or a non-JSON answer is a failure (fail closed): the check guards e-mail sending.
 */
export async function verifyTurnstile(opts: {
  secret: string;
  token: unknown;
  ip?: string | null;
  url?: string;
  fetchFn?: typeof fetch;
}): Promise<boolean> {
  const token = typeof opts.token === 'string' ? opts.token.trim() : '';
  if (!token || token.length > 2048) return false;
  const form = new URLSearchParams({ secret: opts.secret, response: token });
  if (opts.ip) form.set('remoteip', opts.ip);
  try {
    const res = await (opts.fetchFn ?? fetch)(opts.url || TURNSTILE_VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: unknown };
    return data.success === true;
  } catch {
    return false;
  }
}
