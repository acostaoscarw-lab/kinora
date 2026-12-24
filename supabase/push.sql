-- Kinora · avisos al celular. Pégalo en Supabase → SQL Editor → Run (después de crear la función kinora-push).
create table if not exists public.kinora_push_subs (
  endpoint text primary key, fam text not null, prof text not null default '', sub jsonb not null,
  prefs jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create table if not exists public.kinora_push_sent (key text primary key, at timestamptz not null default now());
create table if not exists public.kinora_push_state (id text primary key, v jsonb not null);
create table if not exists public.kinora_push_vapid (id int primary key, pub text not null, priv text not null);
-- Solo la función (con su clave de servicio) puede leer o escribir estas tablas
alter table public.kinora_push_subs enable row level security;
alter table public.kinora_push_sent enable row level security;
alter table public.kinora_push_state enable row level security;
alter table public.kinora_push_vapid enable row level security;

-- Revisar cada minuto
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
select cron.unschedule('kinora-push') where exists (select 1 from cron.job where jobname = 'kinora-push');
select cron.schedule('kinora-push', '* * * * *', $$
  select net.http_post(url := 'KINORA_FUNCTION_URL', body := '{"cron":true}'::jsonb, headers := '{"Content-Type":"application/json"}'::jsonb);
$$);
