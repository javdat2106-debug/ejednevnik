-- Ежедневник: схема базы для Supabase.
-- Выполните целиком в Supabase → SQL Editor → New query → Run.

create table if not exists public.entries (
  id                uuid primary key,
  user_id           uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind              text not null check (kind in ('plan', 'task')),
  ptype             text not null check (ptype in ('day', 'week', 'month', 'year')),
  pkey              text not null,                  -- '2026-11-24' | '2026-11-23' (понедельник) | '2026-11' | '2026'
  hour              smallint check (hour between 0 and 23),
  text              text not null default '',
  done              boolean not null default false,
  color             text,
  pos               double precision not null default 0,
  deleted           boolean not null default false, -- мягкое удаление, чтобы оно синхронизировалось
  updated_at        timestamptz not null default now(),  -- время изменения на устройстве
  server_updated_at timestamptz not null default now()   -- время записи на сервер (курсор синхронизации)
);

create index if not exists entries_user_sync_idx on public.entries (user_id, server_updated_at);

-- Каждый пользователь видит и меняет только свои записи
alter table public.entries enable row level security;

drop policy if exists "entries_select_own" on public.entries;
drop policy if exists "entries_insert_own" on public.entries;
drop policy if exists "entries_update_own" on public.entries;
drop policy if exists "entries_delete_own" on public.entries;

create policy "entries_select_own" on public.entries for select to authenticated using (auth.uid() = user_id);
create policy "entries_insert_own" on public.entries for insert to authenticated with check (auth.uid() = user_id);
create policy "entries_update_own" on public.entries for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "entries_delete_own" on public.entries for delete to authenticated using (auth.uid() = user_id);

grant select, insert, update, delete on public.entries to authenticated;

-- Побеждает более позднее изменение: устаревшая версия с другого устройства не затрёт новую.
create or replace function public.entries_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.updated_at < old.updated_at then
      return null; -- пропустить устаревшее обновление
    end if;
    new.user_id := old.user_id;
  end if;
  new.server_updated_at := clock_timestamp();
  return new;
end;
$$;

drop trigger if exists entries_before_write on public.entries;
create trigger entries_before_write
  before insert or update on public.entries
  for each row execute function public.entries_before_write();

-- Мгновенная доставка изменений на другие открытые устройства (Realtime)
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'entries'
  ) then
    alter publication supabase_realtime add table public.entries;
  end if;
end $$;
