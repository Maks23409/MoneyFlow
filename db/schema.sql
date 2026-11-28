CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, name VARCHAR(100) NOT NULL,
  email VARCHAR(254) UNIQUE NOT NULL, password_hash TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at BIGINT NOT NULL
);
CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(80) NOT NULL, kind VARCHAR(7) NOT NULL CHECK(kind IN ('income','expense')),
  color VARCHAR(7) NOT NULL, UNIQUE(user_id, kind, name), UNIQUE(user_id,id,kind)
);
CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL, kind VARCHAR(7) NOT NULL CHECK(kind IN ('income','expense')),
  amount INTEGER NOT NULL CHECK(amount > 0), occurred_on DATE NOT NULL,
  note VARCHAR(200) NOT NULL DEFAULT '',
  FOREIGN KEY(user_id,category_id,kind) REFERENCES categories(user_id,id,kind) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS budgets (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL, kind VARCHAR(7) NOT NULL DEFAULT 'expense' CHECK(kind = 'expense'),
  month VARCHAR(7) NOT NULL, amount INTEGER NOT NULL CHECK(amount > 0),
  UNIQUE(user_id,category_id,month),
  FOREIGN KEY(user_id,category_id,kind) REFERENCES categories(user_id,id,kind) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS goals (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL, target INTEGER NOT NULL CHECK(target > 0),
  saved INTEGER NOT NULL DEFAULT 0 CHECK(saved >= 0 AND saved <= target)
);
CREATE INDEX IF NOT EXISTS idx_transactions_user_date ON transactions(user_id,occurred_on);
CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(user_id,category_id,occurred_on);
CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON sessions(expires_at);
