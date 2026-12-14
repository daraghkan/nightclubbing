// The guest account: an id and a device secret from the server, kept in this browser under its own key,
// apart from the save slots, so deleting a slot never loses the account.

import { request } from './api';
import type { Credentials } from './api';

const KEY = 'nightclubbing:account';

export const readAccount = (): Credentials | null => {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw === null) return null;
    const value = JSON.parse(raw) as unknown;
    if (typeof value !== 'object' || value === null) return null;
    const v = value as Record<string, unknown>;
    return typeof v.accountId === 'string' && typeof v.secret === 'string' ? { accountId: v.accountId, secret: v.secret } : null;
  } catch (error: unknown) {
    console.warn('Could not read the online account.', error);
    return null;
  }
};

export const writeAccount = (account: Credentials | null): void => {
  try {
    if (account === null) window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, JSON.stringify(account));
  } catch (error: unknown) {
    console.warn('Could not keep the online account.', error);
  }
};

// Forgets an account the server no longer knows.
export const forgetAccount = (): void => writeAccount(null);

// The account, made silently the first time the server can be reached. Null while offline or with no server.
// Calls made while one is on its way share it, so only one account is made.
let making: Promise<Credentials | null> | null = null;

export const ensureAccount = (): Promise<Credentials | null> => {
  const saved = readAccount();
  if (saved) return Promise.resolve(saved);
  making ??= request<Credentials>('POST', '/api/account')
    .then((result) => {
      if (!result.ok) return null;
      writeAccount(result.data);
      return result.data;
    })
    .finally(() => {
      making = null;
    });
  return making;
};
