import { useEffect, useMemo, useState } from 'react'
import { Download, Search, Trash2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { toast } from '../components/ui'
import { Header, NoCourse, downloadCsv } from './common'

export default function Participantes({ course }) {
  const [rows, setRows] = useState(null)
  const [q, setQ] = useState('')
  const [role, setRole] = useState('')

  const load = async () => {
    if (!course) return
    const { data: ps } = await supabase.from('ap_participants').select('*').eq('course_id', course.id).order('created_at', { ascending: false })
    const ids = (ps || []).map((p) => p.id)
    const none = ['00000000-0000-0000-0000-000000000000']
    const [{ data: ans }, { data: st }] = await Promise.all([
      supabase.from('ap_answers').select('participant_id, is_correct, points, session_id').in('participant_id', ids.length ? ids : none),
      supabase.from('ap_study_attempts').select('participant_id, score, total').in('participant_id', ids.length ? ids : none),
    ])
    setRows((ps || []).map((p) => {
      const a = (ans || []).filter((x) => x.participant_id === p.id)
      const s = (st || []).filter((x) => x.participant_id === p.id)
      const best = s.reduce((m, x) => Math.max(m, x.score / x.total), 0)
      return { ...p, live_points: a.reduce((t, x) => t + x.points, 0), live_correct: a.filter((x) => x.is_correct).length, live_answered: a.length,
        study_rounds: s.length, study_best: s.length ? Math.round(best * 100) : null }
    }))
  }
  useEffect(() => { load() }, [course?.id]) // eslint-disable-line
  const shown = useMemo(() => (rows || []).filter((r) => (!role || r.role === role) && (r.name + ' ' + r.posto).toLowerCase().includes(q.toLowerCase())), [rows, q, role])

  if (!course) return <NoCourse />
  async function remove(r) {
    if (!confirm(`Apagar ${r.name} e as suas respostas de forma definitiva?`)) return
    const { error } = await supabase.from('ap_participants').delete().eq('id', r.id)
    if (error) toast(error.message); else load()
  }
  const exportCsv = () => downloadCsv(`participantes_${course.access_code}.csv`, [
    ['Nome', 'Função', 'Posto/Território', 'Registo', 'Pontos ao vivo', 'Certas ao vivo', 'Respondidas ao vivo', 'Rondas de estudo', 'Melhor ronda (%)'],
    ...shown.map((r) => [r.name, r.role, r.posto, new Date(r.created_at).toLocaleString('pt-PT'), r.live_points, r.live_correct, r.live_answered, r.study_rounds, r.study_best ?? '']),
  ])

  return (
    <div className="stack" style={{ gap: 16 }}>
      <Header title="Participantes e resultados" sub="Quem entrou, como respondeu nas sessões ao vivo e no estudo adicional.">
        <button className="btn" onClick={exportCsv} disabled={!shown.length}><Download size={18} />Exportar CSV</button>
      </Header>
      <div className="row">
        <label className="row"><Search size={16} className="muted" /><input className="input" placeholder="Nome ou posto" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Procurar" /></label>
        <select className="select" value={role} onChange={(e) => setRole(e.target.value)} aria-label="Função"><option value="">Todas as funções</option><option>Gestor de Posto</option><option>RTM</option><option>Outra função</option></select>
        <span className="muted small">{shown.length} participantes</span>
      </div>
      <div className="table-wrap">
        <table className="t">
          <thead><tr><th>Nome</th><th>Função</th><th>Posto / território</th><th className="r">Pontos ao vivo</th><th className="r">Certas</th><th className="r">Rondas estudo</th><th className="r">Melhor ronda</th><th /></tr></thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id}>
                <td>{r.name}</td><td>{r.role}</td><td>{r.posto}</td>
                <td className="r">{r.live_points}</td><td className="r">{r.live_correct}/{r.live_answered}</td>
                <td className="r">{r.study_rounds}</td><td className="r">{r.study_best === null ? '—' : r.study_best + '%'}</td>
                <td><button className="btn icon ghost" onClick={() => remove(r)} aria-label={`Apagar ${r.name}`}><Trash2 size={14} /></button></td>
              </tr>
            ))}
            {rows && !shown.length && <tr><td colSpan={8} className="muted">Sem participantes.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
