export const schema=[
  "CREATE TABLE IF NOT EXISTS billing(player TEXT PRIMARY KEY,customer TEXT UNIQUE NOT NULL)",
  "CREATE TABLE IF NOT EXISTS login_ticket (challenge TEXT PRIMARY KEY, token TEXT NOT NULL, pin TEXT NOT NULL, email TEXT NOT NULL, expires INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS mail_delivery(at INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS report(id TEXT PRIMARY KEY, created INTEGER, type TEXT, context TEXT, note TEXT, release TEXT)",
  "CREATE TABLE IF NOT EXISTS rejected_name(name TEXT PRIMARY KEY COLLATE NOCASE)",
  "CREATE TABLE IF NOT EXISTS funnel(day TEXT,cohort TEXT,source TEXT,event TEXT,total INTEGER,PRIMARY KEY(day,cohort,source,event))",
  "CREATE TABLE IF NOT EXISTS account (player TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, data TEXT, revision INTEGER DEFAULT 0, reminder INTEGER, zone TEXT, language TEXT, unsub TEXT UNIQUE, sent TEXT, opted INTEGER, code TEXT)",
  "CREATE TABLE IF NOT EXISTS session (token TEXT PRIMARY KEY, player TEXT NOT NULL, expires INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS session_player ON session(player)",
  "CREATE TABLE IF NOT EXISTS magic (token TEXT PRIMARY KEY, email TEXT NOT NULL, expires INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS request_limit (bucket TEXT PRIMARY KEY, uses INTEGER, expires INTEGER)",
];
