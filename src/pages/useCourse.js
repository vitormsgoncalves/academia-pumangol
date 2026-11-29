import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { rpc } from '../lib/supabase'
import { store } from '../lib/store'

// Carrega a formação a partir do código guardado e valida o participante
export function useCourse(courseId) {
  const nav = useNavigate()
  const [course, setCourse] = useState(null)
  const [participant, setParticipant] = useState(() => store.participant(courseId))
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!store.code) { nav('/'); return }
    let alive = true
    rpc('ap_join', { p_code: store.code }).then(async (c) => {
      if (!alive) return
      if (!c || c.id !== courseId) { store.clearCode(); nav('/'); return }
      setCourse(c)
      const p = store.participant(courseId)
      if (p) {
        const ok = await rpc('ap_check_participant', { p_code: store.code, p_participant: p.id }).catch(() => p)
        if (!ok) { store.clearParticipant(courseId); setParticipant(null) }
      }
    }).catch(() => setError('Sem ligação à plataforma.'))
    return () => { alive = false }
  }, [courseId, tick]) // eslint-disable-line

  return { course, participant, setParticipant, error, reload: () => setTick((t) => t + 1) }
}
