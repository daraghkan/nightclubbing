// Sending email. The game sends one kind: a sign-in link. Mailer is the interface a provider plugs into.
//
// No provider is set up yet, so mailerFor returns null in Cloudflare and the sign-in route answers
// 503 email_unavailable. To add one (Resend, Postmark, Cloudflare Email Service or similar), write a Mailer
// that calls its API with a key from the Pages project's secrets, and return it here when that key is set.

import type { Env } from './env';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
}

export interface Mailer {
  send: (message: MailMessage) => Promise<void>;
  // True when the link is handed back in the reply instead of being emailed (local testing only).
  readonly returnsLinks: boolean;
}

// Local testing: logs the message to the terminal and lets the route return the link.
const devMailer: Mailer = {
  send: async (message) => {
    console.log(`Sign-in email to ${message.to}: ${message.text}`);
  },
  returnsLinks: true,
};

// The test sender works only on this computer, even if EMAIL_DEV_LINKS were set in Cloudflare by mistake:
// handing links back in the reply would let anyone sign in as any email.
const isLocal = (request: Request): boolean => ['localhost', '127.0.0.1'].includes(new URL(request.url).hostname);

export const mailerFor = (env: Env, request: Request): Mailer | null => (env.EMAIL_DEV_LINKS === '1' && isLocal(request) ? devMailer : null);
