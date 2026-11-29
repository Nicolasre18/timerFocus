-- Enhance Focus Timer: ciclos, metas, sonidos, etiquetas y gestión de historial.

alter table public.focus_settings
  add column if not exists long_break_minutes integer not null default 15 check (long_break_minutes between 1 and 60),
  add column if not exists cycles_before_long_break integer not null default 4 check (cycles_before_long_break between 1 and 12),
  add column if not exists daily_goal_minutes integer not null default 120 check (daily_goal_minutes between 1 and 1440),
  add column if not exists sound_name text not null default 'bell' check (char_length(btrim(sound_name)) between 1 and 40);

create table if not exists public.focus_tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

create index if not exists focus_tags_user_name_idx on public.focus_tags (user_id, name);

create trigger focus_tags_updated_at
  before update on public.focus_tags
  for each row execute function public.focus_touch_updated_at();

alter table public.focus_sessions
  add column if not exists tag_id uuid references public.focus_tags (id) on delete set null;

create index if not exists focus_sessions_tag_idx on public.focus_sessions (tag_id);

create or replace function public.focus_check_session_tag_owner()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.tag_id is null then
    return new;
  end if;
  if not exists (
    select 1 from public.focus_tags t
    where t.id = new.tag_id and t.user_id = new.user_id
  ) then
    raise exception 'TAG_OWNER_MISMATCH' using errcode = '22023';
  end if;
  return new;
end;
$$;

drop trigger if exists focus_sessions_tag_owner on public.focus_sessions;
create trigger focus_sessions_tag_owner
  before insert or update of tag_id, user_id on public.focus_sessions
  for each row execute function public.focus_check_session_tag_owner();

alter table public.focus_tags enable row level security;

create policy "focus_tags_select_own" on public.focus_tags
  for select to authenticated using (user_id = auth.uid());
create policy "focus_tags_insert_own" on public.focus_tags
  for insert to authenticated with check (user_id = auth.uid());
create policy "focus_tags_update_own" on public.focus_tags
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "focus_tags_delete_own" on public.focus_tags
  for delete to authenticated using (user_id = auth.uid());

grant select, insert, update, delete on public.focus_tags to authenticated;

create or replace function public.focus_next_break_minutes(p_user uuid)
returns integer
language plpgsql
stable
set search_path = public, pg_temp
as $$
declare
  v_settings public.focus_settings;
  v_completed integer := 0;
  v_session record;
begin
  select * into v_settings from public.focus_settings where user_id = p_user;
  if v_settings.user_id is null then
    return 5;
  end if;

  for v_session in
    select kind, status, planned_seconds
    from public.focus_sessions
    where user_id = p_user and status = 'completed'
    order by started_at asc
  loop
    if v_session.kind = 'focus' then
      v_completed := v_completed + 1;
      if v_completed > v_settings.cycles_before_long_break then
        v_completed := v_settings.cycles_before_long_break;
      end if;
    elsif v_session.kind = 'break' and v_session.planned_seconds >= v_settings.long_break_minutes * 60 then
      v_completed := 0;
    end if;
  end loop;

  if v_completed >= v_settings.cycles_before_long_break then
    return v_settings.long_break_minutes;
  end if;
  return v_settings.break_minutes;
end;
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
  v_break_minutes integer;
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
        v_break_minutes := public.focus_next_break_minutes(v_user);
        begin
          insert into public.focus_sessions (user_id, kind, status, planned_seconds, started_at)
          values (v_user, 'break', 'active', v_break_minutes * 60, p_now)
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
  p_tag_id uuid default null,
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
  if p_tag_id is not null then
    if p_kind <> 'focus' then
      raise exception 'TAG_ONLY_FOR_FOCUS' using errcode = '22023';
    end if;
    if not exists (select 1 from public.focus_tags where id = p_tag_id and user_id = v_user) then
      raise exception 'INVALID_TAG' using errcode = '22023';
    end if;
  end if;

  if exists (
    select 1 from public.focus_sessions
    where user_id = v_user and status in ('active', 'paused')
  ) then
    return null;
  end if;

  begin
    insert into public.focus_sessions (user_id, kind, status, planned_seconds, started_at, tag_id)
    values (v_user, p_kind, 'active', p_planned_seconds, p_now, case when p_kind = 'focus' then p_tag_id else null end)
    returning * into v_row;
  exception when unique_violation then
    return null;
  end;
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
  v_break_minutes integer;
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
      v_break_minutes := public.focus_next_break_minutes(v_user);
      begin
        insert into public.focus_sessions (user_id, kind, status, planned_seconds, started_at)
        values (v_user, 'break', 'active', v_break_minutes * 60, p_now)
        returning * into v_break;
      exception when unique_violation then
        null;
      end;
    end if;
  end if;

  return v_row;
end;
$$;

create or replace function public.focus_save_settings(
  p_focus_minutes integer,
  p_break_minutes integer,
  p_long_break_minutes integer default 15,
  p_cycles_before_long_break integer default 4,
  p_daily_goal_minutes integer default 120,
  p_sound_enabled boolean default true,
  p_sound_name text default 'bell',
  p_auto_start_break boolean default false,
  p_timezone text default 'Europe/Madrid'
)
returns public.focus_settings
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_row public.focus_settings;
  v_sound text := btrim(coalesce(p_sound_name, 'bell'));
begin
  if v_user is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;
  if p_focus_minutes < 1 or p_focus_minutes > 240
     or p_break_minutes < 1 or p_break_minutes > 120
     or p_long_break_minutes < 1 or p_long_break_minutes > 60
     or p_daily_goal_minutes < 1 or p_daily_goal_minutes > 1440 then
    raise exception 'INVALID_DURATION' using errcode = '22023';
  end if;
  if p_cycles_before_long_break < 1 or p_cycles_before_long_break > 12 then
    raise exception 'INVALID_CYCLES' using errcode = '22023';
  end if;
  if char_length(v_sound) < 1 or char_length(v_sound) > 40 then
    raise exception 'INVALID_SOUND' using errcode = '22023';
  end if;
  if char_length(btrim(p_timezone)) < 1 or char_length(p_timezone) > 64
     or not exists (select 1 from pg_timezone_names where name = btrim(p_timezone)) then
    raise exception 'INVALID_TIMEZONE' using errcode = '22023';
  end if;

  insert into public.focus_settings as s (
    user_id, focus_minutes, break_minutes, long_break_minutes, cycles_before_long_break,
    daily_goal_minutes, sound_enabled, sound_name, auto_start_break, timezone
  )
  values (
    v_user, p_focus_minutes, p_break_minutes, p_long_break_minutes, p_cycles_before_long_break,
    p_daily_goal_minutes, p_sound_enabled, v_sound, p_auto_start_break, btrim(p_timezone)
  )
  on conflict (user_id) do update
  set focus_minutes = excluded.focus_minutes,
      break_minutes = excluded.break_minutes,
      long_break_minutes = excluded.long_break_minutes,
      cycles_before_long_break = excluded.cycles_before_long_break,
      daily_goal_minutes = excluded.daily_goal_minutes,
      sound_enabled = excluded.sound_enabled,
      sound_name = excluded.sound_name,
      auto_start_break = excluded.auto_start_break,
      timezone = excluded.timezone
  returning * into v_row;
  return v_row;
end;
$$;

create or replace function public.focus_delete_session(p_session_id uuid)
returns boolean
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_count integer;
begin
  if v_user is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;
  delete from public.focus_sessions where id = p_session_id and user_id = v_user;
  get diagnostics v_count = row_count;
  return v_count > 0;
end;
$$;

revoke all on function
  public.focus_next_break_minutes(uuid),
  public.focus_settle_expired(timestamptz),
  public.focus_start_session(text, integer, uuid, timestamptz),
  public.focus_complete_session(timestamptz),
  public.focus_save_settings(integer, integer, integer, integer, integer, boolean, text, boolean, text),
  public.focus_delete_session(uuid)
  from public, anon;

grant execute on function
  public.focus_next_break_minutes(uuid),
  public.focus_settle_expired(timestamptz),
  public.focus_start_session(text, integer, uuid, timestamptz),
  public.focus_complete_session(timestamptz),
  public.focus_save_settings(integer, integer, integer, integer, integer, boolean, text, boolean, text),
  public.focus_delete_session(uuid)
  to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'focus_tags'
  ) then
    alter publication supabase_realtime add table public.focus_tags;
  end if;
end $$;
