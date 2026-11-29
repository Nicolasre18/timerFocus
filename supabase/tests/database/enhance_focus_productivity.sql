begin;

select plan(10);

insert into auth.users (id, email)
values ('44444444-4444-4444-4444-444444444444', 'enhance@test.local')
on conflict (id) do nothing;

select set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', true);
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
set local role authenticated;

select ok(
  public.focus_save_settings(25, 5, 15, 2, 120, true, 'bell', true, 'Europe/Madrid') is not null,
  'guarda ajustes extendidos'
);

insert into public.focus_tags (user_id, name) values ('44444444-4444-4444-4444-444444444444', 'Trabajo');
select ok(exists(select 1 from public.focus_tags where name = 'Trabajo'), 'crea etiqueta propia');

select ok(
  public.focus_start_session('focus', 1500, (select id from public.focus_tags where name = 'Trabajo'), '2026-11-28 10:00:00+00') is not null,
  'inicia enfoque con etiqueta'
);

select is(
  (select tag_id from public.focus_sessions where status = 'active'),
  (select id from public.focus_tags where name = 'Trabajo'),
  'sesión activa conserva tag_id'
);

select ok(public.focus_stop_session('2026-11-28 10:10:00+00') is not null, 'detiene sesión');
select ok(public.focus_start_session('focus', 1500, null, '2026-11-28 10:11:00+00') is not null, 'inicia segundo enfoque');
select ok(public.focus_complete_session('2026-11-28 10:36:00+00') is not null, 'completa segundo enfoque');

select is(
  (select planned_seconds from public.focus_sessions where kind = 'break' and status = 'active'),
  900,
  'auto start usa descanso largo tras completar ciclo'
);

select ok(public.focus_delete_session((select id from public.focus_sessions where kind = 'break' limit 1)), 'borra sesión propia');

select is(
  (select count(*)::int from public.focus_sessions where kind = 'break'),
  0,
  'la sesión borrada desaparece'
);

select * from finish();
rollback;
