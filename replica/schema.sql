-- Source of truth: web/db/migrations/. This file mirrors 001_init.sql.
-- Expense-splitting app schema. Postgres 15+. Money in integer cents.
-- gen_random_uuid() is built in from Postgres 13.

create table users (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  name text not null,
  avatar_url text,
  default_currency char(3) not null default 'USD',
  is_placeholder boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index users_email_uq on users (lower(email));

create table groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 100),
  type text not null default 'other' check (type in ('home','trip','couple','other')),
  simplify_debts boolean not null default true,
  created_by uuid not null references users(id) on delete restrict,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on groups (created_by);

create table group_members (
  group_id uuid not null references groups(id) on delete cascade,
  user_id uuid not null references users(id) on delete restrict,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index on group_members (user_id);

create table friendships (
  user_low uuid not null references users(id) on delete cascade,
  user_high uuid not null references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_low, user_high),
  check (user_low < user_high)
);
create index on friendships (user_high);

create table expenses (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references groups(id) on delete cascade,  -- null = between friends
  description text not null check (length(description) between 1 and 200),
  cost_cents bigint not null check (cost_cents > 0),
  currency char(3) not null,
  date date not null default current_date,
  category text not null default 'general',
  notes text,
  is_payment boolean not null default false,
  split_mode text not null default 'equal'
    check (split_mode in ('equal','exact','percent','shares','adjust')),
  created_by uuid not null references users(id) on delete restrict,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on expenses (group_id, date desc) where deleted_at is null;
create index on expenses (created_by);

create table expense_shares (
  expense_id uuid not null references expenses(id) on delete cascade,
  user_id uuid not null references users(id) on delete restrict,
  paid_cents bigint not null default 0 check (paid_cents >= 0),
  owed_cents bigint not null default 0 check (owed_cents >= 0),
  split_input numeric,            -- the percent / share count / adjustment the user typed
  primary key (expense_id, user_id)
);
create index on expense_shares (user_id);

-- Backstop: shares must balance with the cost at commit time.
create function check_expense_balanced() returns trigger language plpgsql as $$
declare e_id uuid := coalesce(new.expense_id, old.expense_id);
        c bigint; p bigint; o bigint;
begin
  select cost_cents into c from expenses where id = e_id;
  if c is null then return null; end if;
  select coalesce(sum(paid_cents),0), coalesce(sum(owed_cents),0) into p, o
    from expense_shares where expense_id = e_id;
  if p <> c or o <> c then
    raise exception 'expense % unbalanced: cost %, paid %, owed %', e_id, c, p, o;
  end if;
  return null;
end $$;
create constraint trigger expense_shares_balanced
  after insert or update or delete on expense_shares
  deferrable initially deferred
  for each row execute function check_expense_balanced();

create table comments (
  id uuid primary key default gen_random_uuid(),
  expense_id uuid not null references expenses(id) on delete cascade,
  user_id uuid not null references users(id) on delete restrict,
  body text not null check (length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on comments (expense_id, created_at);

create table activities (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references users(id) on delete restrict,
  group_id uuid references groups(id) on delete cascade,
  type text not null check (type in ('expense_added','expense_updated','expense_deleted',
    'expense_restored','payment_added','group_created','member_added','member_left','comment_added')),
  subject_id uuid,
  data jsonb not null default '{}',
  involves uuid[] not null default '{}',
  created_at timestamptz not null default now()
);
create index on activities (group_id, created_at desc);
create index on activities using gin (involves);
create index on activities (actor_id, created_at desc);

create table invites (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  email text not null,
  group_id uuid references groups(id) on delete cascade,
  invited_by uuid not null references users(id) on delete cascade,
  accepted_at timestamptz,
  expires_at timestamptz not null default now() + interval '30 days',
  created_at timestamptz not null default now()
);
create index on invites (lower(email));
create index on invites (group_id);

-- ---------- auth ----------
create table login_tokens (
  token_hash text primary key,              -- sha256 of the emailed token; the token itself is never stored
  email text not null,
  name text,
  next_path text,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index on login_tokens (lower(email), created_at desc);

create table sessions (
  id_hash text primary key,                 -- sha256 of the cookie value
  user_id uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index on sessions (user_id);

create table rate_limits (
  key text not null,
  window_start timestamptz not null,
  count int not null default 0,
  primary key (key, window_start)
);

create table schema_migrations (name text primary key, applied_at timestamptz not null default now());
