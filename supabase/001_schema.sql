-- Academia Pumangol · esquema (tabelas com prefixo ap_)
create extension if not exists pgcrypto;

create table if not exists public.ap_admins (
  email text primary key,
  created_at timestamptz not null default now()
);

create table if not exists public.ap_courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text,
  description text,
  audience text,
  trainers text,
  access_code text not null unique,
  published boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.ap_days (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.ap_courses(id) on delete cascade,
  number int not null,
  title text not null,
  subtitle text,
  guiding_question text,
  duration text,
  deliverable text,
  pdf_path text,
  content jsonb not null default '[]'::jsonb,
  published boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists ap_days_course on public.ap_days(course_id, number);

create table if not exists public.ap_questions (
  id uuid primary key default gen_random_uuid(),
  day_id uuid not null references public.ap_days(id) on delete cascade,
  kind text not null default 'estudo' check (kind in ('sessao','estudo')),
  audience text not null default 'todos' check (audience in ('todos','gestor','rtm')),
  topic text,
  prompt text not null,
  options jsonb not null,
  correct int not null,
  explanation text,
  active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists ap_questions_day on public.ap_questions(day_id, kind);

create table if not exists public.ap_materials (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.ap_courses(id) on delete cascade,
  day_id uuid references public.ap_days(id) on delete set null,
  title text not null,
  description text,
  category text default 'Anexo',
  file_path text,
  url text,
  file_type text,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.ap_participants (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.ap_courses(id) on delete cascade,
  name text not null,
  role text not null,
  posto text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.ap_live_sessions (
  id uuid primary key default gen_random_uuid(),
  day_id uuid not null references public.ap_days(id) on delete cascade,
  title text not null default 'Questionário',
  status text not null default 'preparada' check (status in ('preparada','espera','a_decorrer','pausa','terminada')),
  question_ids uuid[] not null default '{}',
  duration_minutes numeric not null default 10,
  reveal_seconds int not null default 6,
  started_at timestamptz,
  paused_at timestamptz,
  paused_total numeric not null default 0,
  ended_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.ap_answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.ap_live_sessions(id) on delete cascade,
  participant_id uuid not null references public.ap_participants(id) on delete cascade,
  question_id uuid not null references public.ap_questions(id) on delete cascade,
  choice int not null,
  is_correct boolean not null,
  response_ms int,
  points int not null default 0,
  created_at timestamptz not null default now(),
  unique (session_id, participant_id, question_id)
);

create table if not exists public.ap_study_attempts (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid references public.ap_participants(id) on delete cascade,
  day_id uuid references public.ap_days(id) on delete cascade,
  score int not null,
  total int not null,
  created_at timestamptz not null default now()
);

-- ---------- helpers ----------
create or replace function public.ap_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.ap_admins a where lower(a.email) = lower(coalesce(auth.jwt()->>'email','')));
$$;

-- ---------- RLS ----------
do $$ declare t text; begin
  foreach t in array array['ap_admins','ap_courses','ap_days','ap_questions','ap_materials','ap_participants','ap_live_sessions','ap_answers','ap_study_attempts'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t||'_admin_all', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.ap_is_admin()) with check (public.ap_is_admin())', t||'_admin_all', t);
  end loop;
end $$;

-- participantes precisam de ouvir o estado da sessão ao vivo (sem dados sensíveis)
drop policy if exists ap_live_sessions_read on public.ap_live_sessions;
create policy ap_live_sessions_read on public.ap_live_sessions for select to anon, authenticated using (true);

-- realtime
do $$ begin
  begin alter publication supabase_realtime add table public.ap_live_sessions; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.ap_answers; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.ap_participants; exception when duplicate_object then null; end;
end $$;

-- storage
insert into storage.buckets (id, name, public) values ('academia','academia', true)
on conflict (id) do update set public = true;
drop policy if exists ap_storage_admin on storage.objects;
create policy ap_storage_admin on storage.objects for all to authenticated
  using (bucket_id = 'academia' and public.ap_is_admin())
  with check (bucket_id = 'academia' and public.ap_is_admin());
insert into public.ap_admins(email) values ('goncalvitor@gmail.com') on conflict do nothing;
