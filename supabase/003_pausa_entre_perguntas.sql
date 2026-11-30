-- Pausa entre perguntas (o formador avança) e resposta certa só no fim do tempo.
-- Aplicado no projecto Supabase em 30/11/2026. Ver as funções actuais na base de dados:
-- ap_live_clock, ap_get_live, ap_submit_live, ap_live_results, ap_admin_live.
alter table public.ap_live_sessions
  add column if not exists current_index int not null default 0,
  add column if not exists q_started_at timestamptz,
  add column if not exists auto_advance boolean not null default false;
