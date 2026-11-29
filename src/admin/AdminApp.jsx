import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { LayoutDashboard, GraduationCap, CalendarDays, ListChecks, Radio, Users, FolderOpen, LogOut, ExternalLink } from 'lucide-react'
import { supabase, rpc } from '../lib/supabase'
import { Spinner } from '../components/ui'
import Painel from './Painel'
import Cursos from './Cursos'
import Dias from './Dias'
import Perguntas from './Perguntas'
import Sessoes from './Sessoes'
import Participantes from './Participantes'
import Materiais from './Materiais'

export function useAdmin() {
  const [state, setState] = useState({ loading: true, session: null, admin: false })
  useEffect(() => {
    const check = async (session) => {
      const admin = session ? await rpc('ap_is_admin').catch(() => false) : false
      setState({ loading: false, session, admin })
    }
    supabase.auth.getSession().then(({ data }) => check(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => check(session))
    return () => sub.subscription.unsubscribe()
  }, [])
  return state
}

function Login() {
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault(); setBusy(true); setMsg('')
    const { error } = await supabase.auth.signInWithPassword({ email, password: pw })
    if (error) setMsg('Email ou palavra-passe incorrectos.')
    setBusy(false)
  }
  return (
    <main className="gate">
      <form className="gate-card" onSubmit={submit}>
        <img src="./brand/academia.png" alt="Academia Pumangol" style={{ width: 200 }} />
        <h1 style={{ fontSize: '2rem' }}>Área de gestão</h1>
        <div className="field"><label htmlFor="em" style={{ color: 'rgba(255,255,255,.75)' }}>Email</label><input id="em" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" /></div>
        <div className="field"><label htmlFor="pw" style={{ color: 'rgba(255,255,255,.75)' }}>Palavra-passe</label><input id="pw" className="input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" /></div>
        {msg && <p className="err" role="alert">{msg}</p>}
        <button className="btn leaf" disabled={busy}>{busy ? 'A entrar…' : 'Entrar'}</button>
        <a href="#/" style={{ color: 'rgba(255,255,255,.7)', fontSize: '.9rem' }}>Voltar à entrada dos participantes</a>
      </form>
    </main>
  )
}

const NAV = [
  ['painel', 'Painel', LayoutDashboard, Painel],
  ['formacoes', 'Formações', GraduationCap, Cursos],
  ['dias', 'Dias e conteúdo', CalendarDays, Dias],
  ['perguntas', 'Perguntas', ListChecks, Perguntas],
  ['sessoes', 'Sessões ao vivo', Radio, Sessoes],
  ['participantes', 'Participantes e resultados', Users, Participantes],
  ['materiais', 'Repositório', FolderOpen, Materiais],
]

export default function AdminApp() {
  const { loading, session, admin } = useAdmin()
  const [view, setView] = useState(() => sessionStorage.getItem('ap.admin.view') || 'painel')
  const [courseId, setCourseId] = useState(() => localStorage.getItem('ap.admin.course') || '')
  const [courses, setCourses] = useState([])

  const loadCourses = async () => {
    const { data } = await supabase.from('ap_courses').select('*').order('created_at')
    setCourses(data || [])
    if (data?.length && !data.find((c) => c.id === courseId)) setCourseId(data[0].id)
  }
  useEffect(() => { if (admin) loadCourses() }, [admin]) // eslint-disable-line
  useEffect(() => { sessionStorage.setItem('ap.admin.view', view) }, [view])
  useEffect(() => { if (courseId) localStorage.setItem('ap.admin.course', courseId) }, [courseId])

  if (loading) return <Spinner />
  if (!session) return <Login />
  if (!admin) return (
    <div className="empty" style={{ minHeight: '80vh', justifyContent: 'center' }}>
      <h2 style={{ color: 'var(--petrol-ink)' }}>Sem acesso à gestão</h2>
      <p>A conta {session.user.email} não é administradora da Academia.</p>
      <button className="btn" onClick={() => supabase.auth.signOut()}>Sair</button>
    </div>
  )
  const course = courses.find((c) => c.id === courseId)
  const Cur = NAV.find((n) => n[0] === view)?.[3] || Painel
  return (
    <div className="admin">
      <nav className="admin-nav" aria-label="Gestão">
        <img src="./brand/academia.png" alt="Academia Pumangol" />
        {NAV.map(([k, l, I]) => <button key={k} aria-current={view === k} onClick={() => setView(k)}><I size={18} />{l}</button>)}
        <div className="spacer" />
        <a className="small" href="#/" target="_blank" rel="noreferrer" style={{ color: 'rgba(255,255,255,.7)', padding: '8px 12px', display: 'flex', gap: 8, alignItems: 'center' }}><ExternalLink size={15} />Ver site</a>
        <button onClick={() => supabase.auth.signOut()}><LogOut size={18} />Sair</button>
      </nav>
      <main className="admin-main">
        {courses.length > 0 && view !== 'formacoes' && (
          <div className="row" style={{ marginBottom: 18 }}>
            <label className="small muted" htmlFor="cs">Formação</label>
            <select id="cs" className="select" value={courseId} onChange={(e) => setCourseId(e.target.value)} style={{ maxWidth: 520 }}>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
            {course && <span className="tag">Código: {course.access_code}</span>}
          </div>
        )}
        <AnimatePresence mode="wait">
          <motion.div key={view + courseId} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: .2 }}>
            <Cur course={course} courses={courses} reloadCourses={loadCourses} setCourseId={setCourseId} go={setView} />
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  )
}
