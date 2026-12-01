/** Response headers, applied by Nitro route rules in the production server. */
const everywhere = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  // No script-src: server rendering relies on inline hydration scripts.
  'Content-Security-Policy':
    "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
  'Referrer-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  // Browsers ignore this over plain http, so it's harmless locally.
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Robots-Tag': 'noindex, nofollow',
}

/** Pages and data that can show who drew whom: never cached, for shared phones. */
const secret = { headers: { 'Cache-Control': 'private, no-store' } }

export const routeRules = {
  '/**': { headers: everywhere },
  '/me': secret,
  '/admin': secret,
  '/admin/**': secret,
  '/_serverFn/**': secret,
}
