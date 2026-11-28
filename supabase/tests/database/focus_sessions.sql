begin;

select plan(17);

insert into auth.users (id, email)
values
  ('11111111-1111-1111-1111-111111111111', 'user-a@test.local'),
  ('22222222-2222-2222-2222-222222222222', 'user-b@test.local')
on conflict (id) do nothing;

create or replace function pg_temp.as_user(p_user uuid)
returns void language sql as $$
  select set_config('request.jwt.claim.sub', p_user::text, true);
  select set_config(
    'request.jwt.claims',
    json_build_object('sub', p_user, 'role', 'authenticated')::text,
    true
  );
  set local role authenticated;
$$;

select pg_temp.as_user('11111111-1111-1111-1111-111111111111');

select ok(
  public.focus_start_session('focus', 1500, '2026-11-28 10:00:00+00') is not null,
  'inicia un enfoque de 25 minutos'
);

select ok(
  public.focus_start_session('focus', 1500, '2026-11-28 10:00:01+00') is null,
  'rechaza una segunda sesion activa'
);

select is(
  public.focus_remaining_seconds(
    (select s from public.focus_sessions s where s.user_id = auth.uid()),
    '2026-11-28 10:05:00+00'
  ),
  1200,
  'el tiempo restante usa reloj de pared'
);

throws_ok(
  $$ insert into public.focus_sessions (user_id, kind, status, planned_seconds)
     values ('22222222-2222-2222-2222-222222222222', 'focus', 'active', 1500) $$,
  '42501',
  'RLS impide crear una sesion para otro usuario'
);

select is(
  (select count(*)::int from public.focus_sessions
   where user_id = '22222222-2222-2222-2222-222222222222'),
  0,
  'RLS impide leer sesiones ajenas'
);

select ok(
  public.focus_pause_session('2026-11-28 10:05:00+00') is not null,
  'pausa la sesion activa'
);

select is(
  public.focus_remaining_seconds(
    (select s from public.focus_sessions s where s.status = 'paused'),
    '2026-11-28 10:20:00+00'
  ),
  1200,
  'la pausa congela el tiempo restante'
);

select ok(
  public.focus_resume_session('2026-11-28 10:20:00+00') is not null,
  'reanuda la sesion pausada'
);

select is(
  (select paused_seconds from public.focus_sessions where status = 'active'),
  900,
  'acumula 15 minutos pausados'
);

select is(
  public.focus_remaining_seconds(
    (select s from public.focus_sessions s where s.status = 'active'),
    '2026-11-28 10:25:00+00'
  ),
  900,
  'tras reanudar quedan 15 minutos'
);

throws_ok(
  $$ select public.focus_log_distraction('', '2026-11-28 10:26:00+00') $$,
  '22023',
  'rechaza etiqueta vacia'
);

select ok(
  public.focus_log_distraction('Mensajeria', '2026-11-28 10:26:00+00') is not null,
  'registra una distraccion durante el enfoque'
);

select ok(
  public.focus_complete_session('2026-11-28 10:30:00+00') is null,
  'no completa antes de agotar el tiempo'
);

select ok(
  public.focus_settle_expired('2026-11-28 10:45:00+00') is not null,
  'asienta la sesion vencida al volver'
);

select is(
  (select status from public.focus_sessions where started_at = '2026-11-28 10:00:00+00'),
  'completed',
  'la sesion vencida queda completada'
);

select is(
  (select count(*)::int from public.focus_distractions),
  1,
  'la distraccion queda guardada'
);

throws_ok(
  $$ select public.focus_log_distraction('Otra', '2026-11-28 10:46:00+00') $$,
  '22023',
  'rechaza distracciones sin enfoque activo'
);

select * from finish();
rollback;
