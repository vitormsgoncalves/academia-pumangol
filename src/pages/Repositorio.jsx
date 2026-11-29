import { useEffect, useMemo, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { FileText, FileSpreadsheet, Link as LinkIcon, FileVideo, File, Search, ChevronLeft } from 'lucide-react'
import { rpc, fileUrl } from '../lib/supabase'
import { store } from '../lib/store'
import { Spinner } from '../components/ui'
import { Topbar, useLogout } from './Shell'
import { useCourse } from './useCourse'

const ICON = { pdf: FileText, xlsx: FileSpreadsheet, xls: FileSpreadsheet, csv: FileSpreadsheet, link: LinkIcon, mp4: FileVideo }

export function FileList({ items = [], empty }) {
  if (!items.length) return <div className="empty"><File size={36} /><p>{empty}</p></div>
  const groups = items.reduce((g, m) => { (g[m.category || 'Outros'] ||= []).push(m); return g }, {})
  return (
    <div className="stack" style={{ gap: 28 }}>
      {Object.entries(groups).map(([cat, list]) => (
        <section key={cat}>
          <h2 className="block-title">{cat}</h2>
          <div className="files">
            {list.map((m, i) => {
              const t = (m.file_type || (m.url ? 'link' : 'file')).toLowerCase()
              const I = ICON[t] || File
              const href = fileUrl(m.file_path || m.url)
              return (
                <motion.a key={m.id} className="file" href={href} target="_blank" rel="noreferrer" download={m.file_path ? true : undefined}
                  initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * .05 }} whileHover={{ y: -3 }}>
                  <span className="icon-chip"><I size={22} /></span>
                  <span>
                    <strong>{m.title}</strong>
                    {m.description && <span className="small muted" style={{ display: 'block' }}>{m.description}</span>}
                    <span className="ext">{t}{m.day_number ? ` · Dia ${m.day_number}` : ''}</span>
                  </span>
                </motion.a>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}

export default function Repositorio() {
  const { courseId } = useParams()
  const { course, participant } = useCourse(courseId)
  const logout = useLogout(course)
  const [items, setItems] = useState(null)
  const [q, setQ] = useState('')
  useEffect(() => { rpc('ap_get_materials', { p_code: store.code }).then(setItems).catch(() => setItems([])) }, [])
  const shown = useMemo(() => (items || []).filter((m) => (m.title + ' ' + (m.description || '') + ' ' + (m.category || '')).toLowerCase().includes(q.toLowerCase())), [items, q])
  if (!course || !items) return <Spinner />
  return (
    <>
      <Topbar course={course} participant={participant} onLogout={logout} />
      <section className="day-head" style={{ paddingBottom: 28 }}>
        <div className="wrap">
          <div className="crumbs"><Link to={`/f/${course.id}`}><ChevronLeft size={14} /> Voltar à formação</Link></div>
          <h1>Repositório</h1>
          <p style={{ color: 'rgba(255,255,255,.8)' }}>Anexos, entregáveis e material de estudo de todos os dias.</p>
        </div>
      </section>
      <main className="wrap stack" style={{ padding: '28px 0 60px' }}>
        <label className="row" style={{ maxWidth: 420 }}>
          <Search size={18} className="muted" />
          <input className="input" style={{ flex: 1 }} placeholder="Procurar documento" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Procurar documento" />
        </label>
        <FileList items={shown} empty="Nenhum documento encontrado." />
      </main>
    </>
  )
}
