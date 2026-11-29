// Mesmo cálculo que public.ap_live_clock no servidor
export function computeClock(s, nowMs) {
  const n = s?.question_ids?.length || 0
  if (!n) return { n: 0, phase: 'vazia', index: -1 }
  const slot = (Number(s.duration_minutes) * 60) / n
  const win = Math.max(slot - Number(s.reveal_seconds), 5)
  if (!s.started_at) return { n, slot, window: win, index: -1, phase: 'espera' }
  const end = s.paused_at ? new Date(s.paused_at).getTime() : nowMs
  const el = (end - new Date(s.started_at).getTime()) / 1000 - Number(s.paused_total || 0)
  const idx = Math.floor(el / slot)
  const within = el - idx * slot
  let phase = 'pergunta'
  if (idx >= n) phase = 'fim'
  else if (within >= win) phase = 'resultado'
  const remaining = phase === 'pergunta' ? win - within : phase === 'resultado' ? slot - within : 0
  return { n, slot, window: win, elapsed: el, index: Math.min(idx, n), within, phase, remaining, totalLeft: Math.max(0, n * slot - el) }
}

export const fmtClock = (sec) => {
  const s = Math.max(0, Math.round(sec))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
