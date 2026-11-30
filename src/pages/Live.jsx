import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Pause, Trophy, Radio, Hourglass, X } from 'lucide-react'
import { rpc, serverNow } from '../lib/supabase'
import { store } from '../lib/store'
import { computeClock } from '../lib/clock'
import { ArchTimer, initials } from '../components/ui'
import { QuestionCard } from './Quiz'

export function Leaderboard({ rows = [], meId, limit = 10 }) {
  return (
    <div className="lb">
      <AnimatePresence>
        {rows.slice(0, limit).map((r, i) => (
          <motion.div layout key={r.participant_id} className={`entry ${r.participant_id === meId ? 'me' : ''}`}
            initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * .05, layout: { type: 'spring', stiffness: 300, damping: 30 } }}>
            <span className="pos">{i < 3 ? <Trophy size={20} color={['#c98a00', '#8a9a9b', '#a0522d'][i]} /> : i + 1}</span>
            <span><strong>{r.name}</strong><br /><span className="small muted">{r.role} · {r.posto} · {r.correct}/{r.answered} certas</span></span>
            <span className="pts">{r.points}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

export default function LiveQuiz({ live, participant, onClose }) {
  const s = live.session
  const qs = live.questions
  const [now, setNow] = useState(serverNow())
  const [answers, setAnswers] = useState({})
  const [results, setResults] = useState(null)
  const [err, setErr] = useState('')
  const lastKey = useRef('')

  useEffect(() => { const t = setInterval(() => setNow(serverNow()), 250); return () => clearInterval(t) }, [])

  const clk = computeClock(s, now)
  const ended = s.status === 'terminada' || clk.phase === 'fim'
  const q = clk.index >= 0 && clk.index < qs.length ? qs[clk.index] : null

  const loadResults = () => rpc('ap_live_results', { p_code: store.code, p_session: s.id, p_participant: participant?.id || null }).then(setResults).catch(() => {})

  // carrega resultados sempre que muda a pergunta ou a fase
  const key = `${s.status}-${clk.index}-${clk.phase}`
  useEffect(() => {
    if (key === lastKey.current) return
    lastKey.current = key
    setErr('')
    loadResults()
  }, [key]) // eslint-disable-line

  const reveal = clk.phase === 'resultado'
  const perQ = q && results?.per_question?.find((x) => x.question_id === q.id)
  // se o relógio local chegou ao fim um pouco antes do servidor, tenta outra vez
  useEffect(() => {
    const missing = (reveal && q && !perQ) || (ended && !results)
    if (!missing) return
    const t = setTimeout(loadResults, 1500)
    return () => clearTimeout(t)
  }, [reveal, ended, perQ, results]) // eslint-disable-line

  async function answer(choice) {
    if (!q || !participant) return
    setAnswers((a) => ({ ...a, [q.id]: { choice } }))
    try {
      const r = await rpc('ap_submit_live', { p_code: store.code, p_session: s.id, p_participant: participant.id, p_question: q.id, p_choice: choice })
      if (r.error) { setErr(r.error); setAnswers((a) => { const x = { ...a }; delete x[q.id]; return x }); return }
    } catch (e) { setErr(e.message) }
  }

  const revealedMine = q && results?.me?.answers?.[q.id]
  const pendingChoice = q && results?.my_pending?.[q.id]
  const chosen = q ? (answers[q.id]?.choice ?? revealedMine?.choice ?? (pendingChoice !== undefined ? pendingChoice : undefined)) : undefined

  let body
  if (s.status === 'espera' || clk.phase === 'espera') {
    body = (
      <div className="quiz empty" style={{ paddingTop: 60 }}>
        <motion.div animate={{ rotate: [0, 180, 180, 360] }} transition={{ duration: 2.4, repeat: Infinity }}><Hourglass size={48} color="var(--petrol)" /></motion.div>
        <h2>{s.title}</h2>
        <p>{qs.length} perguntas · {Number(s.duration_minutes)} minutos. Fique nesta página: a primeira pergunta aparece quando o formador iniciar.</p>
        {participant && <div className="row" style={{ justifyContent: 'center' }}><span className="avatar">{initials(participant.name)}</span><strong>{participant.name}</strong></div>}
      </div>
    )
  } else if (ended) {
    const me = results?.me
    body = (
      <div className="quiz">
        <motion.div className="score-hero" initial={{ scale: .9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
          <motion.div initial={{ y: -20, scale: 0 }} animate={{ y: 0, scale: 1 }} transition={{ type: 'spring', delay: .2 }}><Trophy size={48} color="#70a64c" /></motion.div>
          <div className="big">{me?.points ?? 0}</div>
          <p>pontos · {me?.correct ?? 0} de {qs.length} certas{me?.rank ? ` · ${me.rank}.º lugar` : ''}</p>
        </motion.div>
        <h2>Classificação</h2>
        <Leaderboard rows={results?.leaderboard} meId={participant?.id} />
      </div>
    )
  } else if (s.status === 'pausa') {
    body = <div className="quiz empty" style={{ paddingTop: 60 }}><Pause size={48} /><h2>Sessão em pausa</h2><p>O formador fez uma pausa. A pergunta continua quando a sessão for retomada.</p></div>
  } else if (q) {
    const res = reveal && perQ ? {
      choice: chosen, correct: perQ.correct, explanation: perQ.explanation,
      is_correct: chosen !== undefined ? chosen === perQ.correct : undefined, points: revealedMine?.points,
    } : null
    body = (
      <>
        <AnimatePresence mode="wait">
          <QuestionCard key={q.id + (res ? 'r' : '')} q={q} index={clk.index} total={qs.length}
            result={res} chosen={chosen} onAnswer={answer} disabled={reveal || chosen !== undefined}
            distribution={res ? perQ?.counts : null}
            extra={reveal ? <span>{clk.auto ? `A próxima pergunta começa em ${Math.max(0, Math.ceil(clk.remaining))} s` : 'Tempo terminado'}</span> : chosen !== undefined ? <span>Resposta registada</span> : null} />
        </AnimatePresence>
        {!reveal && chosen !== undefined && (
          <div className="quiz"><motion.div className="feedback" style={{ background: 'var(--mist)', color: 'var(--petrol)' }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <Hourglass size={22} /><div><strong>Resposta registada.</strong><p>A resposta certa aparece quando o tempo acabar.</p></div>
          </motion.div></div>
        )}
        {reveal && !perQ && <div className="quiz"><div className="feedback" style={{ background: 'var(--mist)' }}>A carregar o resultado…</div></div>}
        {reveal && perQ && chosen === undefined && <div className="quiz"><div className="feedback ko">Não respondeu a tempo a esta pergunta.</div></div>}
        {reveal && perQ && !clk.auto && (
          <div className="quiz"><motion.div className="feedback" style={{ background: 'var(--leaf-soft)', color: 'var(--petrol)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .6 }}>
            <Radio size={22} /><div><strong>O formador vai comentar esta pergunta.</strong><p>A próxima pergunta aparece quando ele avançar.</p></div>
          </motion.div></div>
        )}
        {err && <div className="quiz"><div className="feedback ko">{err}</div></div>}
      </>
    )
  }

  return (
    <motion.div className="live-overlay" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }}>
      <div className="live-top">
        <div className="wrap">
          {ended ? <span className="live-pill" style={{ background: 'var(--leaf)', color: 'var(--petrol-ink)' }}>Terminado</span> : <span className="live-pill"><span className="live-dot" />Ao vivo</span>}
          <strong style={{ flex: 1 }}>{s.title}</strong>
          {clk.phase === 'pergunta' && s.status === 'a_decorrer' && <ArchTimer remaining={clk.remaining} total={clk.window} />}
          {s.status === 'a_decorrer' && !ended && <span className="small" style={{ opacity: .8 }}>Pergunta {Math.min(clk.index + 1, qs.length)}/{qs.length}</span>}
          {(ended || s.status === 'espera') && <button className="btn icon ghost" style={{ color: '#fff' }} onClick={onClose} aria-label="Fechar"><X size={18} /></button>}
        </div>
      </div>
      <div className="wrap" style={{ padding: '28px 0 60px' }}>{body}</div>
    </motion.div>
  )
}

export function LiveBanner({ live, onOpen }) {
  if (!live) return null
  const label = live.session.status === 'espera' ? 'O formador abriu o questionário' : live.session.status === 'terminada' ? 'Questionário terminado: veja a classificação' : 'Questionário a decorrer'
  return (
    <motion.div className="banner-live" initial={{ y: -40 }} animate={{ y: 0 }}>
      <div className="wrap"><Radio size={18} /> <span style={{ flex: 1 }}>{label}</span><button className="btn sm" style={{ background: '#fff', color: 'var(--pg-red)' }} onClick={onOpen}>Abrir</button></div>
    </motion.div>
  )
}
