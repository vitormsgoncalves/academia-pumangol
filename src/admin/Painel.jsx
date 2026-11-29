import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Users, ListChecks, Radio, FolderOpen, Copy } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { supabase } from '../lib/supabase'
import { toast } from '../components/ui'
import { Header, NoCourse } from './common'

export function joinUrl(code) {
  return `${location.origin}${location.pathname}#/?c=${encodeURIComponent(code)}`
}

export default function Painel({ course, go }) {
  const [stats, setStats] = useState(null)
  useEffect(() => {
    if (!course) return
    ;(async () => {
      const { data: days } = await supabase.from('ap_days').select('id').eq('course_id', course.id)
      const ids = (days || []).map((d) => d.id)
      const [p, q, s, m] = await Promise.all([
        supabase.from('ap_participants').select('id', { count: 'exact', head: true }).eq('course_id', course.id),
        supabase.from('ap_questions').select('id', { count: 'exact', head: true }).in('day_id', ids.length ? ids : ['00000000-0000-0000-0000-000000000000']),
        supabase.from('ap_live_sessions').select('id, title, status').in('day_id', ids.length ? ids : ['00000000-0000-0000-0000-000000000000']),
        supabase.from('ap_materials').select('id', { count: 'exact', head: true }).eq('course_id', course.id),
      ])
      setStats({ participants: p.count || 0, questions: q.count || 0, sessions: s.data || [], materials: m.count || 0 })
    })()
  }, [course])
  if (!course) return <NoCourse />
  const url = joinUrl(course.access_code)
  const cards = [
    ['Participantes', stats?.participants, Users, 'participantes'],
    ['Perguntas', stats?.questions, ListChecks, 'perguntas'],
    ['Sessões ao vivo', stats?.sessions.length, Radio, 'sessoes'],
    ['Documentos', stats?.materials, FolderOpen, 'materiais'],
  ]
  return (
    <div className="stack" style={{ gap: 22 }}>
      <Header title="Painel" sub={course.title} />
      <div className="kpis">
        {cards.map(([l, v, I, k], i) => (
          <motion.button key={l} className="kpi" style={{ textAlign: 'left', cursor: 'pointer' }} onClick={() => go(k)}
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * .06 }} whileHover={{ y: -3 }}>
            <span className="icon-chip"><I size={20} /></span>
            <div className="v" style={{ marginTop: 8 }}>{v ?? '…'}</div><div className="l">{l}</div>
          </motion.button>
        ))}
      </div>
      <div className="panel row" style={{ alignItems: 'flex-start', gap: 22 }}>
        <div className="qr-box" style={{ border: '1px solid var(--line)' }}><QRCodeSVG value={url} size={150} fgColor="#025558" /></div>
        <div className="stack" style={{ flex: 1, minWidth: 240 }}>
          <h3>Entrada dos participantes</h3>
          <p className="muted">Projecte este QR code na sala ou partilhe o link. O código de acesso já vai preenchido.</p>
          <div className="row"><code className="tag" style={{ fontSize: '1rem' }}>{course.access_code}</code></div>
          <div className="row"><input className="input" readOnly value={url} style={{ flex: 1 }} aria-label="Link de entrada" />
            <button className="btn sm" onClick={() => { navigator.clipboard.writeText(url); toast('Link copiado') }}><Copy size={15} />Copiar</button></div>
        </div>
      </div>
      {stats?.sessions.some((s) => s.status !== 'preparada' && s.status !== 'terminada') && (
        <div className="callout warn"><Radio size={22} /><div><h3>Há uma sessão ao vivo aberta</h3><button className="btn sm" style={{ marginTop: 8 }} onClick={() => go('sessoes')}>Gerir sessões</button></div></div>
      )}
    </div>
  )
}
