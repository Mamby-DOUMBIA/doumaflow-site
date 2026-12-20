-- Schéma Supabase pour le centre de contacts DoumaFlow.
-- À exécuter dans le SQL Editor du projet Supabase (ou via supabase db push).

create extension if not exists pgcrypto;

create table if not exists leads (
  id               uuid primary key default gen_random_uuid(),
  reference        text not null unique,
  form_type        text not null default 'demo_request',
  locale           text,
  name             text not null,
  company          text,
  email            text not null,
  phone            text,
  need             text,
  fields           jsonb not null default '{}'::jsonb,
  page_url         text,
  referrer         text,
  user_agent       text,
  ip_hash          text,
  status           text not null default 'new'
                   check (status in ('new','unread','in_progress','waiting','done','converted','rejected','archived')),
  assignee         text,
  internal_notes   text,
  email_status     text not null default 'pending',
  whatsapp_status  text not null default 'pending',
  ack_status       text not null default 'pending',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists leads_created_at_idx on leads (created_at desc);
create index if not exists leads_status_idx on leads (status);
create index if not exists leads_email_idx on leads (email);

create table if not exists notification_attempts (
  id          bigserial primary key,
  lead_id     uuid not null references leads(id) on delete cascade,
  channel     text not null,           -- email_admin | email_ack | whatsapp_admin
  provider    text,
  status      text not null,           -- sent | failed | skipped
  detail      text,
  http_status int,
  created_at  timestamptz not null default now()
);

create index if not exists attempts_lead_idx on notification_attempts (lead_id);
create index if not exists attempts_retry_idx on notification_attempts (channel, status, created_at);

create table if not exists comments (
  id         bigserial primary key,
  lead_id    uuid not null references leads(id) on delete cascade,
  author     text not null default 'admin',
  body       text not null,
  created_at timestamptz not null default now()
);

create index if not exists comments_lead_idx on comments (lead_id);

-- Comptes administrateurs du back-office (auth email + mot de passe).
create table if not exists admin_users (
  id            uuid primary key default gen_random_uuid(),
  email         text not null unique,
  name          text,
  password_hash text not null,          -- format scrypt$sel$hash
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  last_login_at timestamptz
);

create table if not exists admin_sessions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references admin_users(id) on delete cascade,
  token_hash text not null unique,      -- SHA-256 du jeton (jamais le jeton brut)
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists sessions_user_idx on admin_sessions (user_id);
create index if not exists sessions_expiry_idx on admin_sessions (expires_at);

-- RLS : les fonctions Vercel utilisent la service_role key (bypass RLS).
-- Aucune politique publique : les données ne sont JAMAIS exposées sans le back-office.
alter table leads enable row level security;
alter table notification_attempts enable row level security;
alter table comments enable row level security;
alter table admin_users enable row level security;
alter table admin_sessions enable row level security;

-- Mise à jour automatique de updated_at
create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists leads_touch on leads;
create trigger leads_touch before update on leads
  for each row execute function touch_updated_at();

drop trigger if exists admin_users_touch on admin_users;
create trigger admin_users_touch before update on admin_users
  for each row execute function touch_updated_at();

-- Privilèges pour la clé secrète (service_role / sb_secret_) utilisée par l'API Vercel.
-- Le bypass RLS ne dispense pas des GRANT au niveau table.
grant usage on schema public to service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
