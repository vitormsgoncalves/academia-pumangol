// Mesmo cálculo que public.ap_live_clock no servidor.
// Cada pergunta começa em q_started_at. Sem avanço automático, a sessão fica no resultado até o formador avançar.
export function computeClock(s, nowMs) {
  const n = s?.question_ids?.length || 0
  if (!n) return { n: 0, phase: 'vazia', index: -1 }
  const slot = (Number(s.duration_minutes) * 60) / n
  const auto = !!s.auto_advance
  const win = auto ? Math.max(slot - Number(s.reveal_seconds), 5) : Math.max(slot, 5)
  if (!s.q_started_at || s.status === 'preparada' || s.status === 'espera') return { n, slot, window: win, index: -1, phase: 'espera', auto }
  if ((s.current_index ?? 0) >= n) return { n, slot, window: win, index: n, phase: 'fim', auto }
  const end = s.paused_at ? new Date(s.paused_at).getTime() : nowMs
  const el = (end - new Date(s.q_started_at).getTime()) / 1000 - Number(s.paused_total || 0)
  const k = auto ? Math.floor(el / slot) : 0
  const idx = (s.current_index ?? 0) + k
  const within = el - k * slot
  let phase = 'pergunta'
  let remaining = win - within
  if (idx >= n) { phase = 'fim'; remaining = 0 }
  else if (within >= win) { phase = 'resultado'; remaining = auto ? slot - within : null }
  // tempo total restante (estimativa): perguntas por responder × tempo por pergunta
  const totalLeft = Math.max(0, (n - idx - 1) * slot + (phase === 'pergunta' ? remaining : 0))
  return { n, slot, window: win, elapsed: el, index: Math.min(idx, n), within, phase, remaining, totalLeft, auto }
}

export const fmtClock = (sec) => {
  const s = Math.max(0, Math.round(sec))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
