import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { QRCodeSVG } from 'qrcode.react'
import { Play, Pause, SkipForward, Square, DoorOpen, Users, Maximize2, Eye } from 'lucide-react'
import { supabase, rpc, serverNow, setServerTime } from '../lib/supabase'
import { computeClock } from '../lib/clock'
import { ArchTimer, Spinner, toast } from '../components/ui'
import { Leaderboard } from '../pages/Live'
import { useAdmin } from './AdminApp'
import { joinUrl } from './Painel'

const LETTERS = 'ABCDEF'

export default function Ecra() {
  const { id } = useParams()
  const { loading, admin } = useAdmin()
  const [s, setS] = useState(null)
  const [qs, setQs] = useState([])
  const [course, setCourse] = useState(null)
  const [res, setRes] = useState(null)
  const [joined, setJoined] = useState(0)
  const [now, setNow] = useState(Date.now())

  const loadSession = async () => {
    const { data } = await supabase.from('ap_live_sessions').select('*').eq('id', id).single()
    setS(data)
    return data
  }
  useEffect(() => {
    if (!admin) return
    ;(async () => {
      const t0 = performance.now()
      const st = await rpc('ap_server_time')
      setServerTime(st, performance.now() - t0)
      const ses = await loadSession()
      if (!ses) return
      const { data: q } = await supabase.from('ap_questions').select('*').in('id', ses.question_ids)
      setQs(ses.question_ids.map((x) => q.find((y) => y.id === x)).filter(Boolean))
      const { data: d } = await supabase.from('ap_days').select('course_id, ap_courses(*)').eq('id', ses.day_id).single()
      setCourse(d?.ap_courses)
    })()
    const ch = supabase.channel('ecra-' + id).on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'ap_live_sessions', filter: `id=eq.${id}` }, (p) => setS(p.new)).subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [admin, id]) // eslint-disable-line

  useEffect(() => { const t = setInterval(() => setNow(serverNow()), 250); return () => clearInterval(t) }, [])
  useEffect(() => {
    if (!admin || !s) return
    const get = async () => {
      rpc('ap_admin_live_results', { p_session: id }).then(setRes).catch(() => {})
      if (course) {
        const since = new Date(Date.now() - 12 * 3600e3).toISOString()
        const { count } = await supabase.from('ap_participants').select('id', { count: 'exact', head: true }).eq('course_id', course.id).gte('created_at', since)
        setJoined(count || 0)
      }
    }
    get(); const t = setInterval(get, 2000); return () => clearInterval(t)
  }, [admin, s?.status, course?.id]) // eslint-disable-line

  if (loading) return <Spinner />
  if (!admin) return <div className="empty">Entre primeiro na <a href="#/admin">área de gestão</a>.</div>
  if (!s || !course) return <div className="screen"><Spinner label="A preparar o ecrã" /></div>

  const clk = computeClock(s, now)
  const ended = s.status === 'terminada' || clk.phase === 'fim'
  const q = clk.index >= 0 && clk.index < qs.length ? qs[clk.index] : null
  const pq = q && res?.per_question?.find((x) => x.question_id === q.id)
  const reveal = !!pq && (clk.phase === 'resultado' || s.status === 'pausa')
  // durante a pergunta, o formador vê quantos já responderam (sem revelar a distribuição)
  const answeredNow = res?.answered_now ?? null
  const act = (a) => rpc('ap_admin_live', { p_session: id, p_action: a }).then(setS).catch((e) => toast(e.message))

  return (
    <div className="screen">
      <div className="screen-top">
        <img src="./brand/academia.png" alt="Academia Pumangol" style={{ height: 40 }} />
        <strong style={{ flex: 1, fontFamily: 'var(--display)', fontSize: '1.2rem' }}>{s.title}</strong>
        {s.status === 'a_decorrer' && !ended && clk.phase === 'resultado' && !clk.auto && <span className="tag green" style={{ fontSize: '.9rem' }}>Pausa para comentar</span>}
        <div className="row" style={{ gap: 6 }}>
          {s.status === 'preparada' && <button className="btn sm" onClick={() => act('abrir')}><DoorOpen size={15} />Libertar</button>}
          {['preparada', 'espera'].includes(s.status) && <button className="btn sm leaf" onClick={() => act('iniciar')}><Play size={15} />Iniciar</button>}
          {s.status === 'a_decorrer' && !ended && <button className="btn sm ghost" style={{ color: '#fff' }} onClick={() => act('pausar')}><Pause size={15} />Pausar</button>}
          {s.status === 'pausa' && <button className="btn sm leaf" onClick={() => act('retomar')}><Play size={15} />Retomar</button>}
          {s.status === 'a_decorrer' && clk.phase === 'pergunta' && <button className="btn sm ghost" style={{ color: '#fff' }} onClick={() => act('revelar')}><Eye size={15} />Mostrar resposta já</button>}
          {['a_decorrer', 'pausa'].includes(s.status) && !ended && <button className={`btn sm ${clk.phase === 'resultado' ? 'leaf' : 'ghost'}`} style={clk.phase === 'resultado' ? undefined : { color: '#fff' }} onClick={() => act('avancar')}><SkipForward size={15} />{clk.index + 1 >= qs.length ? 'Ver classificação' : 'Próxima pergunta'}</button>}
          {['espera', 'a_decorrer', 'pausa'].includes(s.status) && <button className="btn sm danger" onClick={() => act('terminar')}><Square size={15} />Terminar</button>}
          <button className="btn icon ghost" style={{ color: '#fff' }} onClick={() => document.documentElement.requestFullscreen?.()} aria-label="Ecrã inteiro"><Maximize2 size={16} /></button>
        </div>
      </div>
      <div className="screen-main">
        <div className="stack" style={{ gap: 22, justifyContent: 'center' }}>
          {(['preparada', 'espera'].includes(s.status) || clk.phase === 'espera') && (
            <motion.div className="row" style={{ gap: 40, alignItems: 'center' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="qr-box"><QRCodeSVG value={joinUrl(course.access_code)} size={260} fgColor="#025558" /></div>
              <div className="stack">
                <span style={{ opacity: .75 }}>Leia o QR code ou entre com o código</span>
                <span style={{ fontFamily: 'var(--display)', fontSize: '4rem', fontWeight: 800, letterSpacing: '.12em', color: 'var(--leaf)' }}>{course.access_code}</span>
                <span className="row" style={{ fontSize: '1.4rem' }}><Users /> {joined} participantes identificados</span>
                <span style={{ opacity: .75 }}>{qs.length} perguntas · {Number(s.duration_minutes)} minutos</span>
              </div>
            </motion.div>
          )}
          {q && !ended && s.status !== 'espera' && (
            <AnimatePresence mode="wait">
              <motion.div key={q.id} className="stack" style={{ gap: 18 }} initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -60 }}>
                <div className="row">
                  <span style={{ opacity: .75, flex: 1 }}>Pergunta {clk.index + 1} de {qs.length}{q.topic ? ` · ${q.topic}` : ''}</span>
                  {clk.phase === 'pergunta' && s.status === 'a_decorrer' && <ArchTimer remaining={clk.remaining} total={clk.window} />}
                  {answeredNow !== null && <span className="tag green" style={{ fontSize: '1rem' }}>{answeredNow} respostas</span>}
                </div>
                <h2 className="qprompt">{q.prompt}</h2>
                <div className="opts">
                  {q.options.map((o, i) => {
                    const total = pq?.total || 0
                    const pct = reveal && total ? Math.round(((pq.counts?.[i] || 0) / total) * 100) : null
                    return (
                      <div key={i} className={`opt ${reveal && pq?.correct === i ? 'right' : ''}`}>
                        {pct !== null && <motion.span className="pctbar" initial={{ width: 0 }} animate={{ width: pct + '%' }} transition={{ duration: .8 }} />}
                        <span className="letter">{LETTERS[i]}</span><span>{o}</span>
                        {pct !== null && <span className="pct">{pct}%</span>}
                      </div>
                    )
                  })}
                </div>
                {reveal && pq?.explanation && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ fontSize: '1.15rem', color: 'var(--leaf)' }}>{pq.explanation}</motion.p>}
                {s.status === 'pausa' && <p className="tag" style={{ alignSelf: 'flex-start', fontSize: '1rem' }}>Em pausa</p>}
              </motion.div>
            </AnimatePresence>
          )}
          {ended && (
            <motion.div className="stack" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <h2 style={{ fontSize: '2.6rem' }}>Classificação final</h2>
              <Leaderboard rows={res?.leaderboard} limit={10} />
            </motion.div>
          )}
        </div>
        {!ended && (
          <aside className="panel stack">
            <h3>Classificação</h3>
            {res?.leaderboard?.length ? <Leaderboard rows={res.leaderboard} limit={8} /> : <p style={{ opacity: .7 }}>Ainda sem respostas.</p>}
          </aside>
        )}
      </div>
    </div>
  )
}
