// Bindings and settings from the Cloudflare Pages project (Settings > Bindings and Variables).
// DB is the D1 database. It is missing until the owner binds it, and every route then answers 503,
// which the game treats the same as being offline. See docs/server-setup.md.
export interface Env {
  DB?: D1Database;
  // Mixed into the daily hash used to rate-limit new accounts per network. Set it as a secret: without it a
  // fixed salt from this repo is used, and the hash is then no protection for the address.
  RATE_LIMIT_SALT?: string;
  // Local testing only: "1" makes sign-in links come back in the reply instead of by email. Never set it in Cloudflare.
  EMAIL_DEV_LINKS?: string;
}
