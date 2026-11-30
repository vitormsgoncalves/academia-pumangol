import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CircleCheck, CircleX, Shuffle, Trophy, ArrowRight } from 'lucide-react'
import { rpc } from '../lib/supabase'
import { store, audienceOf } from '../lib/store'
import { Spinner } from '../components/ui'

const LETTERS = 'ABCDEF'

// Uma pergunta com resposta e reacção imediata
export function QuestionCard({ q, index, total, result, chosen, onAnswer, disabled, distribution, extra }) {
  const [picked, setPicked] = useState(null)
  const choose = (i) => { if (disabled || result || picked !== null || chosen !== undefined) return; setPicked(i); onAnswer(i) }
  const sum = distribution ? Object.values(distribution).reduce((a, b) => a + b, 0) : 0
  return (
    <motion.div className="quiz" key={q.id} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: .3 }}>
      <div className="qmeta"><span>Pergunta {index + 1} de {total}{q.topic ? ` · ${q.topic}` : ''}</span>{extra}</div>
      <h2 className="qprompt">{q.prompt}</h2>
      <div className="opts" role="radiogroup" aria-label="Opções">
        {q.options.map((o, i) => {
          let cls = 'opt'
          const mine = (result?.choice ?? chosen ?? picked) === i
          if (result && result.correct === i) cls += ' right'
          else if (result && mine) cls += ' wrong'
          else if (mine) cls += ' picked'
          const pct = distribution && sum ? Math.round(((distribution[i] || 0) / sum) * 100) : null
          return (
            <motion.button key={i} type="button" role="radio" aria-checked={mine} className={cls} onClick={() => choose(i)} disabled={disabled || !!result || picked !== null}
              initial={{ opacity: 0, y: 10 }} animate={result && mine && !result.is_correct ? { opacity: 1, y: 0, x: [0, -8, 8, -5, 5, 0] } : { opacity: 1, y: 0 }}
              transition={{ delay: result ? 0 : i * .06 }} whileTap={{ scale: .98 }}>
              {pct !== null && <motion.span className="pctbar" initial={{ width: 0 }} animate={{ width: pct + '%' }} transition={{ duration: .7 }} />}
              <span className="letter">{LETTERS[i]}</span>
              <span>{o}</span>
              {pct !== null && <span className="pct">{pct}%</span>}
              {result && result.correct === i && pct === null && <CircleCheck size={22} color="var(--pg-green)" style={{ marginLeft: 'auto' }} />}
            </motion.button>
          )
        })}
      </div>
      <AnimatePresence>
        {result && result.is_correct !== undefined && (
          <motion.div className={`feedback ${result.is_correct ? 'ok' : 'ko'}`} initial={{ opacity: 0, y: 10, scale: .97 }} animate={{ opacity: 1, y: 0, scale: 1 }}>
            <motion.span initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 12 }}>
              {result.is_correct ? <CircleCheck size={26} /> : <CircleX size={26} />}
            </motion.span>
            <div>
              <strong>{result.is_correct ? 'Certo!' : 'Não é essa.'}{result.points ? ` +${result.points} pontos` : ''}</strong>
              {result.explanation && <p style={{ marginTop: 2 }}>{result.explanation}</p>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

// Estudo adicional: rondas aleatórias do banco de perguntas
export default function Study({ day, participant }) {
  const [n, setN] = useState(10)
  const [mine, setMine] = useState(true)
  const [qs, setQs] = useState(null)
  const [i, setI] = useState(0)
  const [results, setResults] = useState({})
  const [loading, setLoading] = useState(false)

  async function start() {
    setLoading(true)
    try {
      const data = await rpc('ap_study_round', { p_code: store.code, p_day: day.id, p_n: n, p_audience: mine ? audienceOf(participant?.role) : 'todos' })
      setQs(data || []); setI(0); setResults({})
    } finally { setLoading(false) }
  }
  async function answer(q, choice) {
    const r = await rpc('ap_check_answer', { p_code: store.code, p_question: q.id, p_choice: choice })
    setResults((x) => ({ ...x, [q.id]: { ...r, choice } }))
  }
  const done = qs && i >= qs.length
  const score = Object.values(results).filter((r) => r.is_correct).length

  if (loading) return <Spinner label="A baralhar perguntas" />
  if (!qs) return (
    <div className="quiz">
      <div className="card stack" style={{ padding: 26 }}>
        <span className="icon-chip"><Shuffle size={22} /></span>
        <h2>Estudo adicional</h2>
        <p className="muted">Perguntas sorteadas de um banco de {day.study_count} perguntas sobre este dia. Cada ronda é diferente. Pode repetir as vezes que quiser.</p>
        <div className="field">
          <label>Quantas perguntas nesta ronda?</label>
          <div className="segmented">{[5, 10, 15].map((x) => <button type="button" key={x} aria-pressed={n === x} onClick={() => setN(x)}>{x}</button>)}</div>
        </div>
        {participant && audienceOf(participant.role) !== 'todos' && (
          <label className="row small"><input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} /> Incluir perguntas específicas para {participant.role}</label>
        )}
        <button className="btn" onClick={start}>Começar ronda <ArrowRight size={18} /></button>
      </div>
    </div>
  )
  if (!qs.length) return <div className="empty">Ainda não há perguntas de estudo para este dia.</div>
  if (done) {
    const pct = Math.round((score / qs.length) * 100)
    return (
      <div className="quiz">
        <motion.div className="score-hero" initial={{ scale: .9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
          <motion.div initial={{ rotate: -20, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', delay: .2 }}><Trophy size={44} color="#70a64c" /></motion.div>
          <div className="big">{score}/{qs.length}</div>
          <p style={{ marginTop: 6 }}>{pct >= 80 ? 'Excelente domínio do dia.' : pct >= 50 ? 'Bom caminho. Reveja os temas que falharam.' : 'Vale a pena rever o conteúdo e tentar outra ronda.'}</p>
        </motion.div>
        <div className="stack">
          {qs.map((q, k) => { const r = results[q.id]; return (
            <div key={q.id} className={`feedback ${r?.is_correct ? 'ok' : 'ko'}`}>
              {r?.is_correct ? <CircleCheck size={20} /> : <CircleX size={20} />}
              <div><strong>{k + 1}. {q.prompt}</strong><p className="small">Resposta certa: {q.options[r?.correct]}</p></div>
            </div>
          ) })}
        </div>
        <button className="btn" onClick={start}><Shuffle size={18} /> Nova ronda</button>
      </div>
    )
  }
  const q = qs[i]
  return (
    <div className="stack">
      <div className="quiz"><div className="dots" aria-hidden="true">{qs.map((x, k) => <i key={x.id} className={k === i ? 'cur' : results[x.id] ? (results[x.id].is_correct ? 'ok' : 'ko') : ''} />)}</div></div>
      <AnimatePresence mode="wait">
        <QuestionCard key={q.id} q={q} index={i} total={qs.length} result={results[q.id]} onAnswer={(c) => answer(q, c)} />
      </AnimatePresence>
      {results[q.id] && <div className="quiz"><button className="btn" style={{ alignSelf: 'flex-end' }} onClick={() => {
        if (i + 1 === qs.length && participant) rpc('ap_save_study', { p_code: store.code, p_participant: participant.id, p_day: day.id, p_score: score, p_total: qs.length }).catch(() => {})
        setI(i + 1)
      }}>{i + 1 === qs.length ? 'Ver resultado' : 'Seguinte'} <ArrowRight size={18} /></button></div>}
    </div>
  )
}
