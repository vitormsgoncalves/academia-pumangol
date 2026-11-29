-- Academia Pumangol · funções públicas (participantes) — leitura apenas com código de acesso

create or replace function public.ap_course_by_code(p_code text) returns public.ap_courses
language sql stable security definer set search_path = public as $$
  select * from public.ap_courses where upper(trim(access_code)) = upper(trim(p_code)) and published limit 1;
$$;
revoke all on function public.ap_course_by_code(text) from public, anon, authenticated;

create or replace function public.ap_server_time() returns timestamptz
language sql stable as $$ select now(); $$;

-- Entrar com código: devolve formação + dias
create or replace function public.ap_join(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c public.ap_courses;
begin
  c := public.ap_course_by_code(p_code);
  if c.id is null then return null; end if;
  return jsonb_build_object(
    'id', c.id, 'title', c.title, 'subtitle', c.subtitle, 'description', c.description,
    'audience', c.audience, 'trainers', c.trainers,
    'days', coalesce((select jsonb_agg(jsonb_build_object(
        'id', d.id, 'number', d.number, 'title', d.title, 'subtitle', d.subtitle,
        'guiding_question', d.guiding_question, 'duration', d.duration, 'deliverable', d.deliverable,
        'has_content', jsonb_array_length(d.content) > 0,
        'live', exists(select 1 from public.ap_live_sessions s where s.day_id = d.id and s.status in ('espera','a_decorrer','pausa'))
      ) order by d.number) from public.ap_days d where d.course_id = c.id and d.published), '[]'::jsonb),
    'materials_count', (select count(*) from public.ap_materials m where m.course_id = c.id)
  );
end $$;

-- Conteúdo de um dia
create or replace function public.ap_get_day(p_code text, p_day uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c public.ap_courses; d public.ap_days;
begin
  c := public.ap_course_by_code(p_code);
  if c.id is null then return null; end if;
  select * into d from public.ap_days where id = p_day and course_id = c.id and published;
  if d.id is null then return null; end if;
  return jsonb_build_object(
    'id', d.id, 'number', d.number, 'title', d.title, 'subtitle', d.subtitle,
    'guiding_question', d.guiding_question, 'duration', d.duration, 'deliverable', d.deliverable,
    'pdf_path', d.pdf_path, 'content', d.content,
    'study_count', (select count(*) from public.ap_questions q where q.day_id = d.id and q.active
                    and (q.kind = 'estudo' or exists (select 1 from public.ap_live_sessions s2 where s2.status = 'terminada' and q.id = any(s2.question_ids)))),
    'materials', coalesce((select jsonb_agg(to_jsonb(m) order by m.sort, m.created_at) from public.ap_materials m where m.course_id = c.id and (m.day_id = d.id or m.day_id is null)), '[]'::jsonb)
  );
end $$;

-- Repositório completo da formação
create or replace function public.ap_get_materials(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c public.ap_courses;
begin
  c := public.ap_course_by_code(p_code);
  if c.id is null then return null; end if;
  return coalesce((select jsonb_agg(to_jsonb(m) || jsonb_build_object('day_number', d.number) order by d.number nulls first, m.sort, m.created_at)
    from public.ap_materials m left join public.ap_days d on d.id = m.day_id where m.course_id = c.id), '[]'::jsonb);
end $$;

-- Identificação do participante
create or replace function public.ap_register(p_code text, p_name text, p_role text, p_posto text) returns uuid
language plpgsql security definer set search_path = public as $$
declare c public.ap_courses; pid uuid;
begin
  c := public.ap_course_by_code(p_code);
  if c.id is null then raise exception 'Código inválido'; end if;
  if length(trim(coalesce(p_name,''))) < 2 or length(trim(coalesce(p_posto,''))) < 2 then raise exception 'Dados incompletos'; end if;
  insert into public.ap_participants(course_id, name, role, posto)
  values (c.id, left(trim(p_name), 80), left(trim(p_role), 40), left(trim(p_posto), 80)) returning id into pid;
  return pid;
end $$;

create or replace function public.ap_check_participant(p_code text, p_participant uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c public.ap_courses; r public.ap_participants;
begin
  c := public.ap_course_by_code(p_code);
  select * into r from public.ap_participants where id = p_participant and course_id = c.id;
  if r.id is null then return null; end if;
  return jsonb_build_object('id', r.id, 'name', r.name, 'role', r.role, 'posto', r.posto);
end $$;

-- ---------- Sessão ao vivo ----------
-- estado calculado a partir do relógio do servidor
create or replace function public.ap_live_clock(s public.ap_live_sessions) returns jsonb
language plpgsql stable as $$
declare n int; slot numeric; win numeric; el numeric; idx int; within numeric; phase text;
begin
  n := coalesce(array_length(s.question_ids,1),0);
  if n = 0 then return jsonb_build_object('n',0); end if;
  slot := (s.duration_minutes * 60.0) / n;
  win := greatest(slot - s.reveal_seconds, 5);
  if s.started_at is null then
    return jsonb_build_object('n', n, 'slot', slot, 'window', win, 'index', -1, 'phase', 'espera');
  end if;
  el := extract(epoch from (coalesce(s.paused_at, now()) - s.started_at)) - s.paused_total;
  idx := floor(el / slot);
  within := el - idx * slot;
  if idx >= n then phase := 'fim';
  elsif within < win then phase := 'pergunta';
  else phase := 'resultado'; end if;
  return jsonb_build_object('n', n, 'slot', slot, 'window', win, 'elapsed', el, 'index', least(idx, n), 'within', within, 'phase', phase);
end $$;

-- sessão activa de um dia (perguntas sem resposta correcta)
create or replace function public.ap_get_live(p_code text, p_day uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c public.ap_courses; s public.ap_live_sessions;
begin
  c := public.ap_course_by_code(p_code);
  if c.id is null then return null; end if;
  select ls.* into s from public.ap_live_sessions ls join public.ap_days d on d.id = ls.day_id
   where ls.day_id = p_day and d.course_id = c.id and ls.status in ('espera','a_decorrer','pausa','terminada')
   order by (ls.status <> 'terminada') desc, ls.created_at desc limit 1;
  if s.id is null then return null; end if;
  if s.status = 'terminada' and s.ended_at < now() - interval '3 hours' then return null; end if;
  return jsonb_build_object(
    'session', jsonb_build_object('id', s.id, 'title', s.title, 'status', s.status, 'duration_minutes', s.duration_minutes,
       'reveal_seconds', s.reveal_seconds, 'started_at', s.started_at, 'paused_at', s.paused_at, 'paused_total', s.paused_total, 'question_ids', s.question_ids),
    'clock', public.ap_live_clock(s),
    'server_time', now(),
    'questions', coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'prompt', q.prompt, 'options', q.options, 'topic', q.topic) order by array_position(s.question_ids, q.id))
       from public.ap_questions q where q.id = any(s.question_ids)), '[]'::jsonb)
  );
end $$;

create or replace function public.ap_submit_live(p_code text, p_session uuid, p_participant uuid, p_question uuid, p_choice int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c public.ap_courses; s public.ap_live_sessions; q public.ap_questions; clk jsonb; idx int; ok boolean; ms int; pts int; win numeric; within numeric;
begin
  c := public.ap_course_by_code(p_code);
  if c.id is null then raise exception 'Código inválido'; end if;
  if not exists (select 1 from public.ap_participants where id = p_participant and course_id = c.id) then raise exception 'Participante desconhecido'; end if;
  select * into s from public.ap_live_sessions where id = p_session;
  if s.id is null or s.status <> 'a_decorrer' then return jsonb_build_object('error','A sessão não está a decorrer'); end if;
  clk := public.ap_live_clock(s);
  idx := (clk->>'index')::int;
  if clk->>'phase' <> 'pergunta' or s.question_ids[idx+1] <> p_question then
    return jsonb_build_object('error','Tempo esgotado para esta pergunta');
  end if;
  select * into q from public.ap_questions where id = p_question;
  ok := (q.correct = p_choice);
  win := (clk->>'window')::numeric; within := (clk->>'within')::numeric;
  ms := round(within * 1000);
  pts := case when ok then round(500 + 500 * greatest(0, 1 - within / win)) else 0 end;
  insert into public.ap_answers(session_id, participant_id, question_id, choice, is_correct, response_ms, points)
  values (s.id, p_participant, q.id, p_choice, ok, ms, pts)
  on conflict (session_id, participant_id, question_id) do nothing;
  if not found then return jsonb_build_object('error','Já respondeu a esta pergunta'); end if;
  return jsonb_build_object('is_correct', ok, 'correct', q.correct, 'explanation', q.explanation, 'points', pts, 'response_ms', ms);
end $$;

-- resultados (distribuição de respostas + classificação)
create or replace function public.ap_live_results(p_code text, p_session uuid, p_participant uuid default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c public.ap_courses; s public.ap_live_sessions; clk jsonb; idx int; reveal_upto int;
begin
  c := public.ap_course_by_code(p_code);
  select ls.* into s from public.ap_live_sessions ls join public.ap_days d on d.id = ls.day_id where ls.id = p_session and d.course_id = c.id;
  if s.id is null then return null; end if;
  clk := public.ap_live_clock(s);
  idx := coalesce((clk->>'index')::int, -1);
  -- só revela perguntas cujo tempo já terminou
  reveal_upto := case when s.status = 'terminada' or clk->>'phase' = 'fim' then 9999
                      when clk->>'phase' = 'resultado' then idx + 1 else idx end;
  return jsonb_build_object(
    'per_question', coalesce((select jsonb_agg(jsonb_build_object(
        'question_id', q.id, 'position', array_position(s.question_ids, q.id), 'correct', q.correct, 'explanation', q.explanation,
        'counts', (select coalesce(jsonb_object_agg(a.choice, a.cnt), '{}'::jsonb) from (select choice, count(*) cnt from public.ap_answers where session_id = s.id and question_id = q.id group by choice) a),
        'total', (select count(*) from public.ap_answers where session_id = s.id and question_id = q.id)
      ) order by array_position(s.question_ids, q.id))
      from public.ap_questions q where q.id = any(s.question_ids) and array_position(s.question_ids, q.id) <= reveal_upto), '[]'::jsonb),
    'leaderboard', coalesce((select jsonb_agg(x order by (x->>'points')::int desc) from (
        select jsonb_build_object('participant_id', p.id, 'name', p.name, 'role', p.role, 'posto', p.posto,
          'points', sum(a.points), 'correct', count(*) filter (where a.is_correct), 'answered', count(*)) x
        from public.ap_answers a join public.ap_participants p on p.id = a.participant_id
        where a.session_id = s.id group by p.id order by sum(a.points) desc limit 15) t), '[]'::jsonb),
    'me', case when p_participant is null then null else (select jsonb_build_object(
        'points', coalesce(sum(points),0), 'correct', count(*) filter (where is_correct), 'answered', count(*),
        'rank', (select count(*) + 1 from (select participant_id, sum(points) sp from public.ap_answers where session_id = s.id group by participant_id) r
                 where r.sp > (select coalesce(sum(points),0) from public.ap_answers where session_id = s.id and participant_id = p_participant)),
        'answers', coalesce(jsonb_object_agg(question_id, jsonb_build_object('choice', choice, 'is_correct', is_correct, 'points', points)) filter (where question_id is not null), '{}'::jsonb))
      from public.ap_answers where session_id = s.id and participant_id = p_participant) end,
    'participants', (select count(distinct participant_id) from public.ap_answers where session_id = s.id)
  );
end $$;

-- ---------- Estudo adicional (perguntas rotativas) ----------
create or replace function public.ap_study_round(p_code text, p_day uuid, p_n int default 10, p_audience text default 'todos') returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare c public.ap_courses;
begin
  c := public.ap_course_by_code(p_code);
  if c.id is null then return null; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'prompt', q.prompt, 'options', q.options, 'topic', q.topic, 'kind', q.kind))
    from (select q.* from public.ap_questions q join public.ap_days d on d.id = q.day_id
          where q.day_id = p_day and d.course_id = c.id and q.active
            and (q.kind = 'estudo' or exists (select 1 from public.ap_live_sessions s2 where s2.status = 'terminada' and q.id = any(s2.question_ids)))
            and (p_audience = 'todos' or q.audience in ('todos', p_audience))
            and not exists (select 1 from public.ap_live_sessions s where s.day_id = p_day and s.status in ('espera','a_decorrer','pausa') and q.id = any(s.question_ids))
          order by random() limit greatest(1, least(p_n, 50))) q), '[]'::jsonb);
end $$;

create or replace function public.ap_check_answer(p_code text, p_question uuid, p_choice int) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c public.ap_courses; q public.ap_questions;
begin
  c := public.ap_course_by_code(p_code);
  select q2.* into q from public.ap_questions q2 join public.ap_days d on d.id = q2.day_id where q2.id = p_question and d.course_id = c.id;
  if q.id is null then return null; end if;
  if exists (select 1 from public.ap_live_sessions s where s.status in ('espera','a_decorrer','pausa') and q.id = any(s.question_ids)) then
    return jsonb_build_object('error', 'Pergunta em uso numa sessão ao vivo');
  end if;
  return jsonb_build_object('is_correct', q.correct = p_choice, 'correct', q.correct, 'explanation', q.explanation);
end $$;

create or replace function public.ap_save_study(p_code text, p_participant uuid, p_day uuid, p_score int, p_total int) returns void
language plpgsql security definer set search_path = public as $$
declare c public.ap_courses;
begin
  c := public.ap_course_by_code(p_code);
  if c.id is null then return; end if;
  if not exists (select 1 from public.ap_participants where id = p_participant and course_id = c.id) then return; end if;
  insert into public.ap_study_attempts(participant_id, day_id, score, total) values (p_participant, p_day, least(p_score, p_total), least(p_total, 50));
end $$;

-- ---------- Controlo da sessão (admin) ----------
create or replace function public.ap_admin_live(p_session uuid, p_action text) returns public.ap_live_sessions
language plpgsql security definer set search_path = public as $$
declare s public.ap_live_sessions; clk jsonb; nxt numeric;
begin
  if not public.ap_is_admin() then raise exception 'Sem permissão'; end if;
  select * into s from public.ap_live_sessions where id = p_session for update;
  if p_action = 'abrir' then
    update public.ap_live_sessions set status = 'espera', started_at = null, paused_at = null, paused_total = 0, ended_at = null where id = s.id;
  elsif p_action = 'iniciar' then
    update public.ap_live_sessions set status = 'a_decorrer', started_at = now(), paused_at = null, paused_total = 0, ended_at = null where id = s.id;
  elsif p_action = 'pausar' and s.status = 'a_decorrer' then
    update public.ap_live_sessions set status = 'pausa', paused_at = now() where id = s.id;
  elsif p_action = 'retomar' and s.status = 'pausa' then
    update public.ap_live_sessions set status = 'a_decorrer', paused_total = paused_total + extract(epoch from now() - paused_at), paused_at = null where id = s.id;
  elsif p_action = 'avancar' and s.status in ('a_decorrer','pausa') then
    clk := public.ap_live_clock(s);
    nxt := ((clk->>'index')::int + 1) * (clk->>'slot')::numeric;
    update public.ap_live_sessions set paused_total = paused_total - (nxt - (clk->>'elapsed')::numeric) where id = s.id;
  elsif p_action = 'terminar' then
    update public.ap_live_sessions set status = 'terminada', ended_at = now(), paused_at = coalesce(paused_at, now()) where id = s.id;
  elsif p_action = 'repor' then
    delete from public.ap_answers where session_id = s.id;
    update public.ap_live_sessions set status = 'preparada', started_at = null, paused_at = null, paused_total = 0, ended_at = null where id = s.id;
  end if;
  select * into s from public.ap_live_sessions where id = p_session;
  return s;
end $$;

create or replace function public.ap_admin_live_results(p_session uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare code text;
begin
  if not public.ap_is_admin() then raise exception 'Sem permissão'; end if;
  select c.access_code into code from public.ap_live_sessions s join public.ap_days d on d.id = s.day_id join public.ap_courses c on c.id = d.course_id where s.id = p_session;
  return public.ap_live_results(code, p_session, null);
end $$;

-- permissões
revoke execute on function public.ap_live_clock(public.ap_live_sessions) from public;
grant execute on function public.ap_live_clock(public.ap_live_sessions) to anon, authenticated;
grant execute on function public.ap_server_time() to anon, authenticated;
grant execute on function public.ap_join(text) to anon, authenticated;
grant execute on function public.ap_get_day(text, uuid) to anon, authenticated;
grant execute on function public.ap_get_materials(text) to anon, authenticated;
grant execute on function public.ap_register(text, text, text, text) to anon, authenticated;
grant execute on function public.ap_check_participant(text, uuid) to anon, authenticated;
grant execute on function public.ap_get_live(text, uuid) to anon, authenticated;
grant execute on function public.ap_submit_live(text, uuid, uuid, uuid, int) to anon, authenticated;
grant execute on function public.ap_live_results(text, uuid, uuid) to anon, authenticated;
grant execute on function public.ap_study_round(text, uuid, int, text) to anon, authenticated;
grant execute on function public.ap_check_answer(text, uuid, int) to anon, authenticated;
grant execute on function public.ap_save_study(text, uuid, uuid, int, int) to anon, authenticated;
grant execute on function public.ap_admin_live(uuid, text) to authenticated;
grant execute on function public.ap_admin_live_results(uuid) to authenticated;
grant execute on function public.ap_is_admin() to anon, authenticated;

-- endurecimento
revoke execute on function public.ap_admin_live(uuid, text) from public, anon;
revoke execute on function public.ap_admin_live_results(uuid) from public, anon;
alter function public.ap_server_time() set search_path = public;
alter function public.ap_live_clock(public.ap_live_sessions) set search_path = public;
