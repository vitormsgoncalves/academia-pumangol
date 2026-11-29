// Guarda local do código de acesso e do participante (por formação)
const K = 'ap.v1'
const read = () => { try { return JSON.parse(localStorage.getItem(K)) || {} } catch { return {} } }
const write = (v) => { try { localStorage.setItem(K, JSON.stringify(v)) } catch { /* modo privado */ } }

export const store = {
  get code() { return read().code || '' },
  setCode(code) { write({ ...read(), code }) },
  clearCode() { const s = read(); delete s.code; write(s) },
  participant(courseId) { return (read().participants || {})[courseId] || null },
  setParticipant(courseId, p) { const s = read(); s.participants = { ...(s.participants || {}), [courseId]: p }; write(s) },
  clearParticipant(courseId) { const s = read(); if (s.participants) delete s.participants[courseId]; write(s) },
  progress(dayId) { return (read().progress || {})[dayId] || [] },
  markSeen(dayId, sectionId) {
    const s = read(); const p = new Set((s.progress || {})[dayId] || []); p.add(sectionId)
    s.progress = { ...(s.progress || {}), [dayId]: [...p] }; write(s)
  },
}

export const ROLES = ['Gestor de Posto', 'RTM', 'Outra função']
export const audienceOf = (role) => role === 'RTM' ? 'rtm' : role === 'Gestor de Posto' ? 'gestor' : 'todos'
