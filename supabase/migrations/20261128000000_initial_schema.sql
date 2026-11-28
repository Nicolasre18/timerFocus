-- Focus Timer web: esquema inicial, RLS y transiciones atómicas.

create extension if not exists pgcrypto;

create table public.focus_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  focus_minutes integer not null default 25 check (focus_minutes between 1 and 240),
  break_minutes integer not null default 5 check (break_minutes between 1 and 120),
  sound_enabled boolean not null default true,
  auto_start_break boolean not null default false,
  timezone text not null default 'Europe/Madrid',
  updated_at timestamptz not null default now()
);

create table public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('focus', 'break')),
  status text not null check (status in ('active', 'paused', 'completed', 'stopped')),
  planned_seconds integer not null check (planned_seconds between 1 and 86400),
  started_at timestamptz not null default now(),
  paused_at timestamptz,
  resumed_at timestamptz,
  pause_periods jsonb not null default '[]'::jsonb check (jsonb_typeof(pause_periods) = 'array'),
  paused_seconds integer not null default 0 check (paused_seconds >= 0),
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (paused_at is null or paused_at >= started_at),
  check (resumed_at is null or resumed_at >= paused_at),
  check (ended_at is null or ended_at >= started_at),
  check (status in ('active', 'paused') and ended_at is null or status not in ('active', 'paused') and ended_at is not null)
);

create unique index focus_sessions_one_active_per_user
  on public.focus_sessions (user_id)
  where status in ('active', 'paused');

create index focus_sessions_user_started_idx
  on public.focus_sessions (user_id, started_at desc);

create table public.focus_distractions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  session_id uuid not null references public.focus_sessions (id) on delete cascade,
  label text not null check (char_length(btrim(label)) between 1 and 80),
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index focus_distractions_user_occurred_idx
  on public.focus_distractions (user_id, occurred_at desc);

create index focus_distractions_session_idx
  on public.focus_distractions (session_id);

create or replace function public.focus_touch_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger focus_settings_updated_at
  before update on public.focus_settings
  for each row execute function public.focus_touch_updated_at();

create trigger focus_sessions_updated_at
  before update on public.focus_sessions
  for each row execute function public.focus_touch_updated_at();

create or replace function public.focus_check_distraction_owner()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if not exists (
    select 1 from public.focus_sessions s
    where s.id = new.session_id and s.user_id = new.user_id
  ) then
    raise exception 'SESSION_OWNER_MISMATCH' using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger focus_distractions_owner
  before insert or update of session_id, user_id on public.focus_distractions
  for each row execute function public.focus_check_distraction_owner();

create or replace function public.focus_check_timezone()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if not exists (
    select 1 from pg_catalog.pg_timezone_names where name = new.timezone
  ) then
    raise exception 'INVALID_TIMEZONE' using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger focus_settings_valid_timezone
  before insert or update of timezone on public.focus_settings
  for each row execute function public.focus_check_timezone();

alter table public.focus_settings enable row level security;
alter table public.focus_sessions enable row level security;
alter table public.focus_distractions enable row level security;

create policy "focus_settings_select_own" on public.focus_settings
  for select to authenticated using (user_id = auth.uid());
create policy "focus_settings_insert_own" on public.focus_settings
  for insert to authenticated with check (user_id = auth.uid());
create policy "focus_settings_update_own" on public.focus_settings
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "focus_settings_delete_own" on public.focus_settings
  for delete to authenticated using (user_id = auth.uid());

create policy "focus_sessions_select_own" on public.focus_sessions
  for select to authenticated using (user_id = auth.uid());
create policy "focus_sessions_insert_own" on public.focus_sessions
  for insert to authenticated with check (user_id = auth.uid());
create policy "focus_sessions_update_own" on public.focus_sessions
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "focus_sessions_delete_own" on public.focus_sessions
  for delete to authenticated using (user_id = auth.uid());

create policy "focus_distractions_select_own" on public.focus_distractions
  for select to authenticated using (user_id = auth.uid());
create policy "focus_distractions_insert_own" on public.focus_distractions
  for insert to authenticated with check (user_id = auth.uid());
create policy "focus_distractions_update_own" on public.focus_distractions
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "focus_distractions_delete_own" on public.focus_distractions
  for delete to authenticated using (user_id = auth.uid());

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.focus_settings, public.focus_sessions, public.focus_distractions to authenticated;

-- El tiempo restante se deriva de marcas de tiempo; p_now permite pruebas deterministas.
create or replace function public.focus_remaining_seconds(
  p_session public.focus_sessions,
  p_now timestamptz default now()
)
returns integer
language sql
stable
set search_path = public, pg_temp
as $$
  select greatest(
    0,
    p_session.planned_seconds
      - floor(extract(epoch from (
          case
            when p_session.status = 'paused' then coalesce(p_session.paused_at, p_now)
            else p_now
          end - p_session.started_at
        )))::integer
      + p_session.paused_seconds
  );
$$;

create or replace function public.focus_settle_expired(
  p_now timestamptz default now()
)
returns setof public.focus_sessions
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_settings public.focus_settings;
  v_expired public.focus_sessions;
  v_break public.focus_sessions;
begin
  if v_user is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;

  for v_expired in
    select s.*
    from public.focus_sessions s
    where s.user_id = v_user
      and s.status = 'active'
      and public.focus_remaining_seconds(s, p_now) = 0
    order by s.started_at
  loop
    update public.focus_sessions
    set status = 'completed',
        ended_at = v_expired.started_at
                   + make_interval(secs => v_expired.planned_seconds + v_expired.paused_seconds),
        updated_at = p_now
    where id = v_expired.id
    returning * into v_expired;

    return next v_expired;

    select * into v_settings from public.focus_settings where user_id = v_user;

    if v_expired.kind = 'focus' and v_settings.auto_start_break then
      if not exists (
        select 1 from public.focus_sessions
        where user_id = v_user and status in ('active', 'paused')
      ) then
        begin
          insert into public.focus_sessions (user_id, kind, status, planned_seconds, started_at)
          values (v_user, 'break', 'active', v_settings.break_minutes * 60, p_now)
          returning * into v_break;
          return next v_break;
        exception when unique_violation then
          null;
        end;
      end if;
    end if;
  end loop;
end;
$$;

create or replace function public.focus_start_session(
  p_kind text,
  p_planned_seconds integer,
  p_now timestamptz default now()
)
returns public.focus_sessions
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_row public.focus_sessions;
begin
  if v_user is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;
  if p_kind not in ('focus', 'break') then
    raise exception 'INVALID_KIND' using errcode = '22023';
  end if;
  if p_planned_seconds < 1 or p_planned_seconds > 86400 then
    raise exception 'INVALID_DURATION' using errcode = '22023';
  end if;

  if exists (
    select 1 from public.focus_sessions
    where user_id = v_user and status in ('active', 'paused')
  ) then
    return null;
  end if;

  begin
    insert into public.focus_sessions (user_id, kind, status, planned_seconds, started_at)
    values (v_user, p_kind, 'active', p_planned_seconds, p_now)
    returning * into v_row;
  exception when unique_violation then
    return null;
  end;
  return v_row;
end;
$$;

create or replace function public.focus_pause_session(p_now timestamptz default now())
returns public.focus_sessions
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_row public.focus_sessions;
begin
  if v_user is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;

  update public.focus_sessions
  set status = 'paused',
      paused_at = p_now,
      resumed_at = null,
      pause_periods = pause_periods || jsonb_build_array(jsonb_build_object('start', p_now)),
      updated_at = p_now
  where user_id = v_user and status = 'active'
  returning * into v_row;
  return v_row;
end;
$$;

create or replace function public.focus_resume_session(p_now timestamptz default now())
returns public.focus_sessions
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_row public.focus_sessions;
begin
  if v_user is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;

  update public.focus_sessions
  set status = 'active',
      paused_seconds = paused_seconds
        + case when paused_at is not null
            then floor(extract(epoch from (p_now - paused_at)))::integer
            else 0 end,
      resumed_at = case when paused_at is not null then p_now else null end,
      pause_periods = case
        when paused_at is not null and jsonb_array_length(pause_periods) > 0
          then jsonb_set(
            pause_periods,
            ARRAY[(jsonb_array_length(pause_periods) - 1)::text],
            (pause_periods -> (jsonb_array_length(pause_periods) - 1)) || jsonb_build_object('end', p_now)
          )
        else pause_periods
      end,
      updated_at = p_now
  where user_id = v_user and status = 'paused'
  returning * into v_row;
  return v_row;
end;
$$;

create or replace function public.focus_stop_session(p_now timestamptz default now())
returns public.focus_sessions
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_row public.focus_sessions;
begin
  if v_user is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;

  update public.focus_sessions
  set status = 'stopped',
      paused_seconds = paused_seconds
        + case when status = 'paused' and paused_at is not null
            then floor(extract(epoch from (p_now - paused_at)))::integer
            else 0 end,
      pause_periods = case
        when status = 'paused' and paused_at is not null and jsonb_array_length(pause_periods) > 0
          then jsonb_set(
            pause_periods,
            ARRAY[(jsonb_array_length(pause_periods) - 1)::text],
            (pause_periods -> (jsonb_array_length(pause_periods) - 1)) || jsonb_build_object('end', p_now)
          )
        else pause_periods
      end,
      paused_at = case when paused_at is not null then p_now else null end,
      resumed_at = case when paused_at is not null then null else resumed_at end,
      ended_at = p_now,
      updated_at = p_now
  where user_id = v_user and status in ('active', 'paused')
  returning * into v_row;
  return v_row;
end;
$$;

create or replace function public.focus_complete_session(p_now timestamptz default now())
returns public.focus_sessions
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_row public.focus_sessions;
  v_settings public.focus_settings;
  v_break public.focus_sessions;
begin
  if v_user is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;

  update public.focus_sessions as fs
  set status = 'completed',
      ended_at = fs.started_at + make_interval(secs => fs.planned_seconds + fs.paused_seconds),
      updated_at = p_now
  where fs.user_id = v_user
    and fs.status = 'active'
    and public.focus_remaining_seconds(fs, p_now) = 0
  returning fs.* into v_row;

  if v_row.id is null then
    return null;
  end if;

  select * into v_settings from public.focus_settings where user_id = v_user;

  if v_row.kind = 'focus' and v_settings.auto_start_break then
    if not exists (
      select 1 from public.focus_sessions
      where user_id = v_user and status in ('active', 'paused')
    ) then
      begin
        insert into public.focus_sessions (user_id, kind, status, planned_seconds, started_at)
        values (v_user, 'break', 'active', v_settings.break_minutes * 60, p_now)
        returning * into v_break;
      exception when unique_violation then
        null;
      end;
    end if;
  end if;

  return v_row;
end;
$$;

create or replace function public.focus_log_distraction(
  p_label text,
  p_now timestamptz default now()
)
returns public.focus_distractions
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_session public.focus_sessions;
  v_row public.focus_distractions;
  v_label text := btrim(p_label);
begin
  if v_user is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;
  if char_length(v_label) < 1 or char_length(v_label) > 80 then
    raise exception 'INVALID_LABEL' using errcode = '22023';
  end if;

  select * into v_session
  from public.focus_sessions
  where user_id = v_user and status = 'active' and kind = 'focus';

  if v_session.id is null then
    raise exception 'NO_ACTIVE_FOCUS' using errcode = '22023';
  end if;

  insert into public.focus_distractions (user_id, session_id, label, occurred_at)
  values (v_user, v_session.id, v_label, p_now)
  returning * into v_row;
  return v_row;
end;
$$;

create or replace function public.focus_save_settings(
  p_focus_minutes integer,
  p_break_minutes integer,
  p_sound_enabled boolean,
  p_auto_start_break boolean,
  p_timezone text
)
returns public.focus_settings
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_row public.focus_settings;
begin
  if v_user is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;
  if p_focus_minutes < 1 or p_focus_minutes > 240
     or p_break_minutes < 1 or p_break_minutes > 120 then
    raise exception 'INVALID_DURATION' using errcode = '22023';
  end if;
  if char_length(btrim(p_timezone)) < 1 or char_length(p_timezone) > 64
     or not exists (select 1 from pg_timezone_names where name = btrim(p_timezone)) then
    raise exception 'INVALID_TIMEZONE' using errcode = '22023';
  end if;

  insert into public.focus_settings as s (
    user_id, focus_minutes, break_minutes, sound_enabled, auto_start_break, timezone
  )
  values (v_user, p_focus_minutes, p_break_minutes, p_sound_enabled, p_auto_start_break, btrim(p_timezone))
  on conflict (user_id) do update
  set focus_minutes = excluded.focus_minutes,
      break_minutes = excluded.break_minutes,
      sound_enabled = excluded.sound_enabled,
      auto_start_break = excluded.auto_start_break,
      timezone = excluded.timezone
  returning * into v_row;
  return v_row;
end;
$$;

create or replace function public.focus_delete_history()
returns void
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;

  delete from public.focus_distractions where user_id = v_user;
  delete from public.focus_sessions where user_id = v_user;
end;
$$;

revoke all on function
  public.focus_remaining_seconds(public.focus_sessions, timestamptz),
  public.focus_settle_expired(timestamptz),
  public.focus_start_session(text, integer, timestamptz),
  public.focus_pause_session(timestamptz),
  public.focus_resume_session(timestamptz),
  public.focus_stop_session(timestamptz),
  public.focus_complete_session(timestamptz),
  public.focus_log_distraction(text, timestamptz),
  public.focus_save_settings(integer, integer, boolean, boolean, text),
  public.focus_delete_history()
  from public, anon;

grant execute on function
  public.focus_remaining_seconds(public.focus_sessions, timestamptz),
  public.focus_settle_expired(timestamptz),
  public.focus_start_session(text, integer, timestamptz),
  public.focus_pause_session(timestamptz),
  public.focus_resume_session(timestamptz),
  public.focus_stop_session(timestamptz),
  public.focus_complete_session(timestamptz),
  public.focus_log_distraction(text, timestamptz),
  public.focus_save_settings(integer, integer, boolean, boolean, text),
  public.focus_delete_history()
  to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'focus_sessions'
  ) then
    alter publication supabase_realtime add table public.focus_sessions;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'focus_distractions'
  ) then
    alter publication supabase_realtime add table public.focus_distractions;
  end if;
end $$;
