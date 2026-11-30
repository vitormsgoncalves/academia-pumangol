import { useCallback, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { BookOpen, Presentation, Radio, Shuffle, FolderOpen, Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { rpc, supabase, fileUrl, setServerTime } from '../lib/supabase'
import { store } from '../lib/store'
import { Icon, Spinner } from '../components/ui'
import { Blocks } from '../blocks/Blocks'
import { Topbar, IdentifyModal, useLogout } from './Shell'
import { useCourse } from './useCourse'
import PdfViewer from './PdfViewer'
import Study from './Quiz'
import LiveQuiz, { LiveBanner, Leaderboard } from './Live'
import { FileList } from './Repositorio'

function Conteudo({ day }) {
  const sections = day.content || []
  const [cur, setCur] = useState(0)
  const [seen, setSeen] = useState(() => store.progress(day.id))
  useEffect(() => { if (sections[cur]) { store.markSeen(day.id, sections[cur].id); setSeen(store.progress(day.id)) } }, [cur]) // eslint-disable-line
  if (!sections.length) return <div className="empty">O conteúdo interactivo deste dia ainda não está disponível.</div>
  const go = (i) => { setCur(i); window.scrollTo({ top: document.querySelector('.content-layout')?.offsetTop - 70, behavior: 'smooth' }) }
  const s = sections[cur]
  return (
    <div className="content-layout">
      <nav className="toc" aria-label="Secções">
        <div className="progress-line" aria-label={`${seen.length} de ${sections.length} secções vistas`}><motion.div animate={{ width: `${(seen.length / sections.length) * 100}%` }} /></div>
        {sections.map((x, i) => (
          <button key={x.id} aria-current={i === cur} onClick={() => go(i)}>
            <Icon name={x.icon} size={17} />{x.title}
            {seen.includes(x.id) && i !== cur && <Check size={15} className="seen" />}
          </button>
        ))}
      </nav>
      <div>
        <AnimatePresence mode="wait">
          <motion.div key={s.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: .3 }}>
            <Blocks blocks={s.blocks} />
          </motion.div>
        </AnimatePresence>
        <div className="section-nav">
          {cur > 0 ? <button className="btn ghost" onClick={() => go(cur - 1)}><ChevronLeft size={18} />{sections[cur - 1].title}</button> : <span />}
          {cur < sections.length - 1 && <button className="btn" onClick={() => go(cur + 1)}>{sections[cur + 1].title}<ChevronRight size={18} /></button>}
        </div>
      </div>
    </div>
  )
}

export default function Dia() {
  const { courseId, dayId } = useParams()
  const [params, setParams] = useSearchParams()
  const { course, participant, setParticipant } = useCourse(courseId)
  const logout = useLogout(course)
  const [day, setDay] = useState(null)
  const [live, setLive] = useState(null)
  const [liveOpen, setLiveOpen] = useState(false)
  const tab = params.get('t') || 'conteudo'
  const setTab = (t) => setParams({ t }, { replace: true })

  useEffect(() => {
    setDay(null); setLive(null); setLiveOpen(false)
    rpc('ap_get_day', { p_code: store.code, p_day: dayId }).then(setDay).catch(() => setDay(false))
  }, [dayId])

  const loadLive = useCallback(async () => {
    const t0 = performance.now()
    const l = await rpc('ap_get_live', { p_code: store.code, p_day: dayId }).catch(() => null)
    if (l?.server_time) setServerTime(l.server_time, performance.now() - t0)
    setLive((prev) => {
      if (l && (!prev || prev.session.status !== l.session.status) && ['espera', 'a_decorrer'].includes(l.session.status)) setLiveOpen(true)
      return l
    })
  }, [dayId])

  // tempo real: o formador abre/inicia/pausa a sessão
  useEffect(() => {
    loadLive()
    const ch = supabase.channel('live-' + dayId)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ap_live_sessions', filter: `day_id=eq.${dayId}` }, () => loadLive())
      .subscribe()
    const poll = setInterval(loadLive, 20000)
    return () => { supabase.removeChannel(ch); clearInterval(poll) }
  }, [dayId, loadLive])

  if (day === false) return <div className="empty">Não foi possível abrir este dia. <Link to="/">Voltar</Link></div>
  if (!course || !day) return <Spinner />

  const liveActive = live && live.session.status !== 'terminada'
  const tabs = [
    ['conteudo', 'Conteúdo', BookOpen],
    ['slides', 'Slides', Presentation],
    ['ao-vivo', 'Ao vivo', Radio],
    ['estudo', 'Estudo', Shuffle],
    ['materiais', 'Materiais', FolderOpen],
  ]

  return (
    <>
      <Topbar course={course} participant={participant} onLogout={logout} />
      {live && !liveOpen && <LiveBanner live={live} onOpen={() => setLiveOpen(true)} />}
      <section className="day-head">
        <div className="wrap">
          <div className="crumbs"><Link to={`/f/${course.id}`}>{course.title.split(' ').slice(0, 4).join(' ')}…</Link><span>/</span><span>Dia {day.number}</span></div>
          <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>Dia {day.number}: {day.title}</motion.h1>
          {day.guiding_question && <p className="guiding">{day.guiding_question}</p>}
          <div className="tabs" role="tablist">
            {tabs.map(([k, l, I]) => (
              <button key={k} role="tab" className="tab" aria-selected={tab === k} onClick={() => setTab(k)}>
                {tab === k && <motion.span layoutId="tabbg" className="tab-bg" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
                <I size={17} /><span>{l}</span>
                {k === 'ao-vivo' && liveActive && <span className="badge">●</span>}
              </button>
            ))}
          </div>
        </div>
      </section>
      <main className="wrap" style={{ paddingBottom: 60 }}>
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .2 }} style={{ paddingTop: tab === 'conteudo' ? 0 : 28 }}>
            {tab === 'conteudo' && <Conteudo key={day.id} day={day} />}
            {tab === 'slides' && <PdfViewer url={fileUrl(day.pdf_path)} fileName={`Dia_${day.number}.pdf`} />}
            {tab === 'estudo' && <Study key={day.id} day={day} participant={participant} />}
            {tab === 'materiais' && <FileList items={day.materials} empty="Ainda não há materiais para este dia." />}
            {tab === 'ao-vivo' && (
              live ? (
                <div className="quiz">
                  <div className="card stack" style={{ padding: 26 }}>
                    <span className="live-pill" style={{ alignSelf: 'flex-start', background: liveActive ? 'var(--pg-red)' : 'var(--muted)' }}><span className="live-dot" />{liveActive ? 'Ao vivo' : 'Terminado'}</span>
                    <h2>{live.session.title}</h2>
                    <p className="muted">{live.questions.length} perguntas · {Number(live.session.duration_minutes)} minutos</p>
                    <button className="btn" onClick={() => setLiveOpen(true)}>{liveActive ? 'Entrar no questionário' : 'Ver classificação'}</button>
                  </div>
                </div>
              ) : (
                <div className="empty">
                  <motion.div animate={{ scale: [1, 1.12, 1] }} transition={{ duration: 2, repeat: Infinity }}><Radio size={42} color="var(--petrol)" /></motion.div>
                  <h2 style={{ color: 'var(--petrol-ink)' }}>Sem questionário aberto</h2>
                  <p>Quando o formador libertar as perguntas, abrem-se aqui automaticamente. Mantenha esta página aberta.</p>
                </div>
              )
            )}
          </motion.div>
        </AnimatePresence>
      </main>
      <AnimatePresence>
        {live && liveOpen && participant && <LiveQuiz live={live} participant={participant} onClose={() => setLiveOpen(false)} />}
      </AnimatePresence>
      <IdentifyModal open={!participant} course={course} onDone={setParticipant} />
    </>
  )
}

export { Leaderboard }
