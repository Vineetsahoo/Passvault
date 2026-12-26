-- PassVault schema. Everything named *_blob or wrapped_* is ciphertext made in
-- the browser. The server has no key that can open it.

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  auth_hash text not null,
  wrapped_key jsonb not null,
  recovery_hash text not null,
  recovery_wrapped_key jsonb not null,
  prefs_blob jsonb,
  totp_secret text,
  totp_pending text,
  totp_last_step bigint not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  device text not null,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists sessions_user_idx on sessions(user_id);
create index if not exists sessions_expires_idx on sessions(expires_at);

create table if not exists items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  kind text not null check (kind in ('password','pass','document','transaction')),
  data_blob jsonb not null,
  rev integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists items_user_idx on items(user_id);

create table if not exists files (
  item_id uuid primary key references items(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  data_blob jsonb not null,
  size integer not null,
  created_at timestamptz not null default now()
);
create index if not exists files_user_idx on files(user_id);

create table if not exists backups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  snapshot jsonb not null,
  item_count integer not null,
  reason text not null default 'manual' check (reason in ('manual','scheduled','before_restore')),
  created_at timestamptz not null default now()
);
create index if not exists backups_user_idx on backups(user_id, created_at desc);

create table if not exists shares (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  label_blob jsonb not null,
  data_blob jsonb not null,
  max_views integer not null check (max_views between 1 and 100),
  views integer not null default 0,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists shares_user_idx on shares(user_id, created_at desc);
create index if not exists shares_expires_idx on shares(expires_at);

create table if not exists events (
  id bigint generated always as identity primary key,
  user_id uuid not null references users(id) on delete cascade,
  type text not null,
  detail text,
  device text,
  created_at timestamptz not null default now()
);
create index if not exists events_user_idx on events(user_id, id desc);

create table if not exists contact_messages (
  id bigint generated always as identity primary key,
  name text not null,
  email text not null,
  topic text not null,
  message text not null,
  created_at timestamptz not null default now()
);

create table if not exists rate_limits (
  key text primary key,
  count integer not null,
  resets_at timestamptz not null
);
create index if not exists rate_limits_resets_idx on rate_limits(resets_at);
