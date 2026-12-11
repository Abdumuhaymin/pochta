CREATE TABLE IF NOT EXISTS users (
  phone TEXT PRIMARY KEY CHECK (phone ~ '^\+[1-9][0-9]{7,14}$'),
  role TEXT NOT NULL CHECK (role IN ('customer','intake','sorter','warehouse','courier')),
  password TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  phone TEXT NOT NULL REFERENCES users(phone) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE TABLE IF NOT EXISTS shipments (
  id TEXT PRIMARY KEY,
  customer_phone TEXT NOT NULL REFERENCES users(phone),
  recipient TEXT NOT NULL,
  city TEXT NOT NULL,
  address TEXT NOT NULL,
  weight DOUBLE PRECISION NOT NULL CHECK (weight BETWEEN 0.01 AND 1000),
  stage INTEGER NOT NULL DEFAULT 0 CHECK (stage BETWEEN 0 AND 5),
  history JSONB NOT NULL CHECK (jsonb_typeof(history) = 'array')
);
CREATE INDEX IF NOT EXISTS shipments_customer_idx ON shipments(customer_phone);
CREATE INDEX IF NOT EXISTS shipments_stage_idx ON shipments(stage);
