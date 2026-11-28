begin;

select plan(8);

insert into auth.users (id, email)
values ('33333333-3333-3333-3333-333333333333', 'pauses@test.local')
on conflict (id) do nothing;

select set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}',
  true
);
set local role authenticated;

select ok(
  public.focus_start_session('focus', 1500, '2026-11-28 10:00:00+00') is not null,
  'inicia el enfoque'
);
select ok(
  public.focus_pause_session('2026-11-28 10:05:00+00') is not null,
  'primera pausa'
);
select ok(
  public.focus_resume_session('2026-11-28 10:20:00+00') is not null,
  'primera reanudación'
);
select ok(
  public.focus_pause_session('2026-11-28 10:25:00+00') is not null,
  'segunda pausa'
);
select ok(
  public.focus_resume_session('2026-11-28 10:35:00+00') is not null,
  'segunda reanudación'
);
select is(
  (select paused_seconds from public.focus_sessions where user_id = auth.uid()),
  1500,
  'acumula 25 minutos de pausa'
);
select is(
  (select jsonb_array_length(pause_periods) from public.focus_sessions where user_id = auth.uid()),
  2,
  'conserva los dos periodos de pausa'
);
select is(
  public.focus_remaining_seconds(
    (select s from public.focus_sessions s where s.user_id = auth.uid()),
    '2026-11-28 10:50:00+00'
  ),
  0,
  'agota el bloque a las 10:50'
);

select * from finish();
rollback;
