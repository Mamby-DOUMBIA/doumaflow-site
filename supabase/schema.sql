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

-- RLS : les fonctions Vercel utilisent la service_role key (bypass RLS).
-- Aucune politique publique : les données ne sont JAMAIS exposées sans le back-office.
alter table leads enable row level security;
alter table notification_attempts enable row level security;
alter table comments enable row level security;

-- Mise à jour automatique de updated_at
create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists leads_touch on leads;
create trigger leads_touch before update on leads
  for each row execute function touch_updated_at();
