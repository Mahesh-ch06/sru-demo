import { createHmac, timingSafeEqual } from 'node:crypto';

const cookieName = '__Host-sru-demo';
const week = 7 * 24 * 60 * 60;
const nowSeconds = () => Math.floor(Date.now() / 1000);

function same(a, b) {
  const supplied = Buffer.from(a);
  const expected = Buffer.from(b);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

function sign(scope, expiry) {
  const tag = createHmac('sha256', process.env.DEMO_ACCESS_CODE)
    .update('sru-buddy:' + scope + ':' + expiry)
    .digest().subarray(0, 16).toString('base64url');
  return expiry.toString(36) + '.' + tag;
}

// Run only from the project owner's terminal. No public endpoint issues invitations.
export function invitation() {
  if (!process.env.DEMO_ACCESS_CODE) throw Error('Set DEMO_ACCESS_CODE first.');
  return sign('invite', nowSeconds() + week);
}

function verifiedExpiry(scope, input, now) {
  if (!/^[a-z0-9]{6,9}\.[\w-]{22}$/.test(input)) return 0;
  const expiry = parseInt(input.split('.')[0], 36);
  if (expiry <= now || expiry > now + week + 60) return 0;
  return same(input, sign(scope, expiry)) ? expiry : 0;
}

export function access(request) {
  const secret = process.env.DEMO_ACCESS_CODE;
  if (!secret) return { allowed: true };
  const now = nowSeconds();
  const code = request.headers.get('x-demo-code') || '';
  // Continue to accept existing private links. New links carry only a time-limited pass.
  const expiry = same(code, secret) ? now + week : verifiedExpiry('invite', code, now);
  if (expiry) {
    const cookie = cookieName + '=' + sign('session', expiry) + '; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=' + (expiry - now);
    return { allowed: true, cookie };
  }
  const saved = (request.headers.get('cookie') || '').split(/;\s*/)
    .find(c => c.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
  return { allowed: Boolean(saved && verifiedExpiry('session', saved, now)) };
}
