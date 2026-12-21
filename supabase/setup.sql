-- Kinora: datos compartidos de la familia (perfiles, listas y progreso).
create table if not exists public.kinora_family (
  id text primary key check (char_length(id) between 20 and 64),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
-- Nadie puede leer la tabla directamente: solo con el código secreto de la familia.
alter table public.kinora_family enable row level security;

create or replace function public.kinora_get(fam text) returns jsonb
language sql security definer set search_path = public as $$
  select data from public.kinora_family where id = fam;
$$;

create or replace function public.kinora_put(fam text, body jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if char_length(fam) < 20 or octet_length(body::text) > 300000 then
    raise exception 'datos no válidos';
  end if;
  insert into public.kinora_family (id, data, updated_at) values (fam, body, now())
  on conflict (id) do update set data = excluded.data, updated_at = now();
end $$;

revoke all on function public.kinora_get(text) from public;
revoke all on function public.kinora_put(text, jsonb) from public;
grant execute on function public.kinora_get(text) to anon, authenticated;
grant execute on function public.kinora_put(text, jsonb) to anon, authenticated;
