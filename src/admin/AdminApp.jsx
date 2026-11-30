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

const isReset = () => new URLSearchParams(location.search).get('reset') === '1'
const resetUrl = () => `${location.origin}${location.pathname}?reset=1#/admin`

export function useAdmin() {
  const [state, setState] = useState({ loading: true, session: null, admin: false, recovery: false })
  useEffect(() => {
    const check = async (session, event) => {
      const admin = session ? await rpc('ap_is_admin').catch(() => false) : false
      setState((s) => ({ loading: false, session, admin, recovery: s.recovery || event === 'PASSWORD_RECOVERY' || (isReset() && !!session) }))
    }
    supabase.auth.getSession().then(({ data }) => check(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((e, session) => check(session, e))
    return () => sub.subscription.unsubscribe()
  }, [])
  const done = () => { history.replaceState(null, '', `${location.pathname}#/admin`); setState((s) => ({ ...s, recovery: false })) }
  return { ...state, done }
}

function NewPassword({ onDone }) {
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault(); setMsg('')
    if (pw.length < 8) return setMsg('Use pelo menos 8 caracteres.')
    if (pw !== pw2) return setMsg('As duas palavras-passe não coincidem.')
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password: pw })
    setBusy(false)
    if (error) return setMsg(error.message)
    onDone()
  }
  return (
    <main className="gate">
      <form className="gate-card" onSubmit={submit}>
        <img src="./brand/academia.png" alt="Academia Pumangol" style={{ width: 200 }} />
        <h1 style={{ fontSize: '2rem' }}>Nova palavra-passe</h1>
        <p>Escolha a nova palavra-passe para entrar na área de gestão.</p>
        <div className="field"><label htmlFor="np1" style={{ color: 'rgba(255,255,255,.75)' }}>Nova palavra-passe</label><input id="np1" className="input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" /></div>
        <div className="field"><label htmlFor="np2" style={{ color: 'rgba(255,255,255,.75)' }}>Repetir</label><input id="np2" className="input" type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" /></div>
        {msg && <p className="err" role="alert">{msg}</p>}
        <button className="btn leaf" disabled={busy}>{busy ? 'A guardar…' : 'Guardar e entrar'}</button>
      </form>
    </main>
  )
}

function Login() {
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [msg, setMsg] = useState(isReset() ? 'O link de recuperação expirou ou foi aberto noutro browser. Peça um novo e abra-o neste mesmo browser.' : '')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault(); setBusy(true); setMsg(''); setInfo('')
    const { error } = await supabase.auth.signInWithPassword({ email, password: pw })
    if (error) setMsg('Email ou palavra-passe incorrectos.')
    setBusy(false)
  }
  async function forgot() {
    setMsg(''); setInfo('')
    if (!/^\S+@\S+\.\S+$/.test(email)) return setMsg('Escreva primeiro o seu email no campo acima.')
    setBusy(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: resetUrl() })
    setBusy(false)
    if (error) return setMsg(error.message)
    setInfo('Enviámos um email com um link para definir a nova palavra-passe. Abra-o neste mesmo browser.')
  }
  return (
    <main className="gate">
      <form className="gate-card" onSubmit={submit}>
        <img src="./brand/academia.png" alt="Academia Pumangol" style={{ width: 200 }} />
        <h1 style={{ fontSize: '2rem' }}>Área de gestão</h1>
        <div className="field"><label htmlFor="em" style={{ color: 'rgba(255,255,255,.75)' }}>Email</label><input id="em" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" /></div>
        <div className="field"><label htmlFor="pw" style={{ color: 'rgba(255,255,255,.75)' }}>Palavra-passe</label><input id="pw" className="input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" /></div>
        {msg && <p className="err" role="alert">{msg}</p>}
        {info && <p role="status" style={{ color: '#d9efc9', fontWeight: 600 }}>{info}</p>}
        <button className="btn leaf" disabled={busy}>{busy ? 'A entrar…' : 'Entrar'}</button>
        <button type="button" onClick={forgot} disabled={busy} style={{ background: 'none', border: 0, color: '#fff', textDecoration: 'underline', alignSelf: 'flex-start', padding: 0 }}>Esqueci-me da palavra-passe</button>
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
  const { loading, session, admin, recovery, done } = useAdmin()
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
  if (session && recovery) return <NewPassword onDone={done} />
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
