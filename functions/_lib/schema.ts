// The database schema, applied by the server itself on first use, so the owner never has to run SQL.
// Each entry runs once, in order; schema_version records how far a database has got. Only ever add entries.

const MIGRATIONS: readonly (readonly string[])[] = [
  [
    `CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      secret_hash TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      last_seen_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS clubs (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      slot INTEGER NOT NULL,
      club_name TEXT NOT NULL,
      progress_json TEXT NOT NULL,
      last_played TEXT NOT NULL,
      nights INTEGER NOT NULL,
      credibility INTEGER NOT NULL,
      tier INTEGER NOT NULL,
      claimed_nights INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      UNIQUE (account_id, slot)
    )`,
    `CREATE TABLE IF NOT EXISTS rate_limits (
      key TEXT PRIMARY KEY,
      count INTEGER NOT NULL,
      expires_at INTEGER NOT NULL
    )`,
  ],
  // The hottest clubs board: heat from the checked numbers, and the name as other players see it.
  [
    'ALTER TABLE clubs ADD COLUMN heat INTEGER NOT NULL DEFAULT 0',
    "ALTER TABLE clubs ADD COLUMN public_name TEXT NOT NULL DEFAULT ''",
    'CREATE INDEX IF NOT EXISTS clubs_by_heat ON clubs (heat DESC, updated_at)',
  ],
  // Email-link sign-in: an optional email per account, more devices per account, and one-use links.
  [
    'ALTER TABLE accounts ADD COLUMN email TEXT',
    'CREATE UNIQUE INDEX IF NOT EXISTS accounts_by_email ON accounts (email) WHERE email IS NOT NULL',
    `CREATE TABLE IF NOT EXISTS devices (
      secret_hash TEXT PRIMARY KEY,
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      created_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS sign_in_links (
      token_hash TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    )`,
  ],
  // Invites: a public invite code per account, who invited whom, and the rewards it earned.
  [
    'ALTER TABLE accounts ADD COLUMN invite_code TEXT',
    'ALTER TABLE accounts ADD COLUMN invited_by TEXT',
    'ALTER TABLE accounts ADD COLUMN invited_at INTEGER',
    'CREATE UNIQUE INDEX IF NOT EXISTS accounts_by_invite_code ON accounts (invite_code) WHERE invite_code IS NOT NULL',
    'CREATE INDEX IF NOT EXISTS accounts_by_inviter ON accounts (invited_by, invited_at)',
    `CREATE TABLE IF NOT EXISTS rewards (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      kind TEXT NOT NULL,
      friend_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      claimed_at INTEGER,
      UNIQUE (account_id, kind, friend_id)
    )`,
  ],
  // The shared street: friends, visits and the tips visitors leave.
  [
    `CREATE TABLE IF NOT EXISTS friends (
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      friend_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (account_id, friend_id)
    )`,
    `CREATE TABLE IF NOT EXISTS visits (
      visitor_id TEXT NOT NULL,
      club_id TEXT NOT NULL,
      day TEXT NOT NULL,
      rewarded INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (visitor_id, club_id, day)
    )`,
    'CREATE INDEX IF NOT EXISTS visits_by_club ON visits (club_id, day)',
    `CREATE TABLE IF NOT EXISTS gifts (
      id TEXT PRIMARY KEY,
      club_id TEXT NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
      cash INTEGER NOT NULL,
      credibility INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      claimed_at INTEGER
    )`,
    'CREATE INDEX IF NOT EXISTS gifts_by_club ON gifts (club_id, claimed_at)',
  ],
];

let ready: Promise<void> | null = null;

const migrate = async (db: D1Database): Promise<void> => {
  await db.prepare('CREATE TABLE IF NOT EXISTS schema_version (version INTEGER NOT NULL)').run();
  const row = await db.prepare('SELECT version FROM schema_version LIMIT 1').first<{ version: number }>();
  const current = row?.version ?? 0;
  for (let v = current; v < MIGRATIONS.length; v += 1) {
    const statements = (MIGRATIONS[v] ?? []).map((sql) => db.prepare(sql));
    const mark = v === 0 && row === null ? 'INSERT INTO schema_version (version) VALUES (?)' : 'UPDATE schema_version SET version = ?';
    await db.batch([...statements, db.prepare(mark).bind(v + 1)]);
  }
};

// Runs the migrations once per server instance. A failure is retried on the next request.
export const ensureSchema = (db: D1Database): Promise<void> => {
  if (ready === null) {
    ready = migrate(db).catch((error: unknown) => {
      ready = null;
      throw error;
    });
  }
  return ready;
};
