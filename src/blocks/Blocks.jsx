import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, Eye, EyeOff, MessageCircleQuestion, Download } from 'lucide-react'
import { Arches, CountUp, Icon, MotionIcon, Reveal, fmtKz, fmtN } from '../components/ui'

const stagger = (i) => ({ initial: { opacity: 0, y: 16 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-40px' }, transition: { duration: 0.45, delay: i * 0.06 } })

function Title({ children }) { return children ? <h2 className="block-title">{children}</h2> : null }

function Intro({ b }) {
  return (
    <section className="intro">
      <Arches className="arches" />
      <div className="kicker">{b.kicker}</div>
      <h2>{b.title}</h2>
      {b.text && <p>{b.text}</p>}
      {b.question && <motion.div className="q" initial={{ opacity: 0, scale: .9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: .9 }}>
        <MessageCircleQuestion size={18} /> {b.question}</motion.div>}
    </section>
  )
}

function Cards({ b }) {
  const cols = b.cols || 3
  return (
    <section>
      <Title>{b.title}</Title>
      <div className="icard-grid" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(${cols >= 5 ? 170 : cols === 4 ? 200 : 230}px, 1fr))` }}>
        {b.items.map((it, i) => (
          <motion.div className="icard" key={i} {...stagger(i)}>
            {it.icon && <MotionIcon name={it.icon} delay={i * 0.06} />}
            <h3>{it.title}</h3>
            <p>{it.text}</p>
          </motion.div>
        ))}
      </div>
    </section>
  )
}

function Message({ b }) {
  return (
    <Reveal className="message">
      <h2>{b.title}</h2>
      <p>{b.text}</p>
    </Reveal>
  )
}

function Kpis({ b }) {
  return (
    <section>
      {b.caption && <div className="caption">{b.caption}</div>}
      <div className="kpis">
        {b.items.map((k, i) => (
          <motion.div className={`kpi ${k.tone || ''}`} key={i} {...stagger(i)}>
            <div className="v"><CountUp text={k.v} /></div>
            <div className="l">{k.l}</div>
            {k.n && <div className="n">{k.n}</div>}
          </motion.div>
        ))}
      </div>
    </section>
  )
}

// Células com "Verde", "Amarelo" ou "Vermelho" ganham um semáforo
const LIGHT = { Verde: 'green', Amarelo: 'amber', Vermelho: 'red' }
function Cell({ v }) {
  const t = String(v ?? '')
  const m = t.match(/(Verde|Amarelo|Vermelho)/)
  if (!m) return t
  const [before, after] = [t.slice(0, m.index).trim(), t.slice(m.index + m[1].length).trim()]
  return (
    <span className="light-cell">
      {before && <span>{before}</span>}
      <motion.span className={`light ${LIGHT[m[1]]}`} initial={{ scale: 0 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ type: 'spring', stiffness: 400, damping: 15 }}>{m[1]}</motion.span>
      {after && <span>{after}</span>}
    </span>
  )
}

function Table({ b }) {
  const al = b.align || []
  return (
    <section>
      <Title>{b.title}</Title>
      <Reveal className="table-wrap">
        <table className="t">
          <thead><tr>{b.cols.map((c, i) => <th key={i} className={al[i] === 'r' ? 'r' : ''}>{c}</th>)}</tr></thead>
          <tbody>
            {b.rows.map((r, i) => (
              <motion.tr key={i} className={(b.total && i === b.rows.length - 1 ? 'total ' : '') + (b.highlightRow === i ? 'hl' : '')}
                initial={{ opacity: 0, x: -10 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}>
                {r.map((c, j) => <td key={j} className={al[j] === 'r' ? 'r' : ''}><Cell v={c} /></td>)}
              </motion.tr>
            ))}
          </tbody>
        </table>
      </Reveal>
      {b.foot && <p className="foot">{b.foot}</p>}
    </section>
  )
}

function Compare({ b }) {
  return (
    <section>
      <Title>{b.title}</Title>
      <div className="compare">
        {[b.left, b.right].map((s, i) => (
          <motion.div className="side" key={i} initial={{ opacity: 0, x: i ? 24 : -24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: .5 }}>
            <header><Icon name={s.icon} />{s.title}</header>
            <dl>{s.rows.map(([k, v], j) => <div key={j}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          </motion.div>
        ))}
      </div>
    </section>
  )
}

function Formula({ b }) {
  return (
    <Reveal className="formula">
      <h3>{b.title}</h3>
      {b.text && <p className="text">{b.text}</p>}
      <div className="line"><span>Fórmula</span><code>{b.formula}</code></div>
      {b.sub && <div className="line"><span>Substituição</span><code>{b.sub}</code></div>}
      <motion.div className="line" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: .5 }}>
        <span>Resultado</span><span className="result">{b.result}</span>
      </motion.div>
      {b.note && <p className="note">{b.note}</p>}
    </Reveal>
  )
}

function Callout({ b }) {
  const icon = b.tone === 'ok' ? 'check' : b.tone === 'warn' ? 'alert' : 'lightbulb'
  return (
    <Reveal className={`callout ${b.tone || ''}`}>
      <MotionIcon name={icon} />
      <div><h3>{b.title}</h3><p>{b.text}</p></div>
    </Reveal>
  )
}

function List({ b }) {
  return (
    <section>
      <Title>{b.title}</Title>
      <div className={`numlist ${b.tone || ''}`}>
        {b.items.map((it, i) => (
          <motion.div className="item" key={i} {...stagger(i)}>
            <span className="badge-n">{b.numbered ? i + 1 : '!'}</span>
            <div><strong>{it.title}</strong><div className="muted">{it.text}</div></div>
          </motion.div>
        ))}
      </div>
    </section>
  )
}

function Steps6({ b }) {
  const [open, setOpen] = useState(null)
  return (
    <section>
      <Title>{b.title}</Title>
      {b.caption && <div className="caption">{b.caption} · toque num número para ver a definição</div>}
      <div className="six">
        {b.items.map((it, i) => (
          <motion.button type="button" className={`cell ${i === b.items.length - 1 ? 'last' : ''}`} key={i} {...stagger(i)}
            onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} whileTap={{ scale: .97 }}>
            <span className="l">{it.l}</span>
            <span className="v"><CountUp text={it.v} /></span>
            <AnimatePresence>{open === i && <motion.span className="d" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>{it.d}</motion.span>}</AnimatePresence>
          </motion.button>
        ))}
      </div>
    </section>
  )
}

function Bars({ b }) {
  const dec = b.items.every((x) => Number.isInteger(x.v)) ? 0 : b.decimals ?? 2
  const max = Math.max(...b.items.map((x) => Math.abs(x.v)))
  const hasNeg = b.items.some((x) => x.v < 0)
  const minV = Math.min(0, ...b.items.map((x) => x.v))
  const range = Math.max(...b.items.map((x) => x.v), 0) - minV || 1
  const zero = hasNeg ? (-minV / range) * 100 : 0
  return (
    <section className="chart">
      <h3 style={{ marginBottom: 14 }}>{b.title}</h3>
      <div className="hbars">
        {b.items.map((it, i) => {
          const w = hasNeg ? (Math.abs(it.v) / range) * 100 : (it.v / max) * 100
          const left = hasNeg ? (it.v < 0 ? zero - w : zero) : 0
          return (
            <div className="hbar" key={i}>
              <span>{it.l}</span>
              <div className="track">
                {hasNeg && <span className="zero" style={{ left: `${zero}%` }} />}
                <motion.div className={`fill ${it.accent ? 'accent' : ''} ${it.v < 0 ? 'neg' : ''}`} style={{ left: `${left}%` }}
                  initial={{ width: 0 }} whileInView={{ width: `${w}%` }} viewport={{ once: true }} transition={{ duration: .8, delay: i * 0.08, ease: 'easeOut' }} />
              </div>
              <strong className="r">{fmtN(it.v, dec)}</strong>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function Waterfall({ b }) {
  let run = 0
  const bars = b.steps.map((s) => {
    if (s.total) { run = s.v; return { ...s, from: 0, to: s.v } }
    const from = run; run += s.v; return { ...s, from, to: run }
  })
  const top = Math.max(...bars.map((x) => Math.max(x.from, x.to))) * 1.15
  return (
    <section className="chart">
      <h3>{b.title}</h3>
      <div className="wf">
        {bars.map((s, i) => {
          const lo = Math.min(s.from, s.to), hi = Math.max(s.from, s.to)
          const cls = s.total ? 'total' : s.v >= 0 ? 'pos' : 'neg'
          return (
            <div className="col" key={i}>
              <div className="area">
                <motion.div className={`bar ${cls}`} style={{ bottom: `${(lo / top) * 100}%` }}
                  initial={{ height: 0, opacity: 0 }} whileInView={{ height: `${((hi - lo) / top) * 100}%`, opacity: 1 }} viewport={{ once: true }}
                  transition={{ duration: .5, delay: i * 0.35, ease: 'easeOut' }} />
                <motion.div className="val" style={{ bottom: `calc(${(hi / top) * 100}% + 4px)`, color: s.total ? 'var(--petrol)' : s.v >= 0 ? 'var(--pg-green)' : 'var(--pg-red)' }}
                  initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.35 + .4 }}>
                  {s.total ? '' : s.v > 0 ? '+' : ''}{fmtN(s.v, 2)}
                </motion.div>
              </div>
              <div className="lab">{s.l}</div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function Split({ b }) {
  const colors = ['var(--petrol)', 'var(--leaf)']
  return (
    <section>
      <Title>{b.title}</Title>
      <div className="split">
        {[b.left, b.right].map((s, i) => (
          <div className="card" key={i}>
            <strong>{s.l}</strong>
            <div className="stacked">
              {s.items.map((it, j) => (
                <motion.div key={j} style={{ background: colors[j] }} initial={{ width: 0 }} whileInView={{ width: `${it.v}%` }} viewport={{ once: true }} transition={{ duration: 1, delay: .2 + i * .3 }}>
                  {it.v > 10 ? fmtN(it.v, 1) + '%' : ''}
                </motion.div>
              ))}
            </div>
            <div className="row small">{s.items.map((it, j) => <span key={j} className="row" style={{ gap: 6 }}><i style={{ width: 10, height: 10, borderRadius: 3, background: colors[j], display: 'inline-block' }} />{it.l} · {fmtN(it.v, 1)}%</span>)}</div>
          </div>
        ))}
      </div>
      {b.note && <p className="foot" style={{ fontSize: '.95rem', color: 'var(--petrol)', fontWeight: 600 }}>{b.note}</p>}
    </section>
  )
}

function Glossary({ b }) {
  const [open, setOpen] = useState(0)
  return (
    <section>
      <Title>{b.title}</Title>
      <div className="gloss">
        {b.items.map((it, i) => (
          <button type="button" key={i} onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
            <span className="term">{it.term}<motion.span animate={{ rotate: open === i ? 180 : 0 }}><ChevronDown size={18} /></motion.span></span>
            <AnimatePresence initial={false}>
              {open === i && <motion.span initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>{it.def}</motion.span>}
            </AnimatePresence>
          </button>
        ))}
      </div>
    </section>
  )
}

function Exercise({ b }) {
  const [show, setShow] = useState(false)
  return (
    <Reveal className="exercise">
      <span className="aud">{b.audience}</span>
      <h3>{b.title}</h3>
      <p className="muted">{b.data}</p>
      <ol>{b.tasks.map((t, i) => <li key={i}>{t}</li>)}</ol>
      {b.solution && (
        <>
          <button type="button" className="btn ghost sm" style={{ alignSelf: 'flex-start' }} onClick={() => setShow(!show)} aria-expanded={show}>
            {show ? <EyeOff size={16} /> : <Eye size={16} />} {show ? 'Esconder resolução' : 'Ver resolução'}
          </button>
          <AnimatePresence>
            {show && (
              <motion.div className="solution" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                {b.solution.lines.map((l, i) => <motion.p key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * .15 }}>{l}</motion.p>)}
                {b.solution.decision && <p><strong>Decisão: </strong>{b.solution.decision}</p>}
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </Reveal>
  )
}

function Reflect({ b }) {
  return (
    <section>
      <Title>{b.title}</Title>
      <div className="reflect">
        {b.items.map((it, i) => (
          <motion.div className="card" key={i} {...stagger(i)}>
            <h3>{it.title}</h3>
            <p style={{ marginTop: 6 }}>{it.text}</p>
            <textarea className="textarea" placeholder="Notas pessoais (ficam só neste dispositivo)" aria-label={`Notas: ${it.title}`}
              defaultValue={localStorage.getItem('note:' + it.text.slice(0, 40)) || ''}
              onChange={(e) => { try { localStorage.setItem('note:' + it.text.slice(0, 40), e.target.value) } catch { /* */ } }} />
          </motion.div>
        ))}
      </div>
    </section>
  )
}

function Deliverable({ b }) {
  return (
    <section>
      <Table b={{ title: b.title, cols: b.cols, rows: b.rows, foot: b.foot }} />
      <div className="row" style={{ marginTop: 12 }}>
        <div className="callout ok" style={{ flex: 1 }}>
          <MotionIcon name="clipboard" />
          <div><h3>{b.questionsTitle || 'Três perguntas obrigatórias'}</h3><ol style={{ margin: '4px 0 0', paddingLeft: 18 }}>{(b.questions || []).map((q, i) => <li key={i}>{q}</li>)}</ol></div>
        </div>
      </div>
      <a className="btn leaf" style={{ marginTop: 12 }} href={new URL(b.file || 'templates/Ficha_Leitura_Mensal_Dia1.xlsx', document.baseURI).href} download>
        <Download size={18} /> {b.fileLabel || 'Descarregar a ficha em Excel'}
      </a>
    </section>
  )
}

// Simulador do mapa de resultados (PA Urbano, base Setembro)
function Simulator({ b }) {
  const base = { gas: 300000, die: 250000, loja: 20, lub: 6, serv: 2, perda: 0, custos: 15.1 }
  const [v, setV] = useState(base)
  const r = useMemo(() => {
    const comb = v.gas * 18 + v.die * 20
    const naoComb = v.loja * 1e6 * 0.28 + v.lub * 1e6 * 0.25 + v.serv * 1e6 * 0.8
    const margem = comb + naoComb
    const perdas = v.perda * 400
    const res = margem - perdas - v.custos * 1e6
    const fact = v.gas * 300 + v.die * 420 + (v.loja + v.lub + v.serv) * 1e6
    return { comb, naoComb, margem, perdas, res, fact, litros: v.gas + v.die }
  }, [v])
  const set = (k) => (e) => setV({ ...v, [k]: Number(e.target.value) })
  const sliders = [
    ['gas', 'Litros de gasolina', 150000, 450000, 5000, (x) => fmtN(x) + ' l'],
    ['die', 'Litros de gasóleo', 100000, 400000, 5000, (x) => fmtN(x) + ' l'],
    ['loja', 'Vendas da loja', 5, 35, 0.5, (x) => fmtN(x, 1) + ' M Kz'],
    ['perda', 'Perda de gasóleo', 0, 4000, 100, (x) => fmtN(x) + ' l'],
    ['custos', 'Custos operacionais', 10, 22, 0.1, (x) => fmtN(x, 1) + ' M Kz'],
  ]
  return (
    <section>
      <Title>{b.title}</Title>
      {b.text && <p className="muted" style={{ marginBottom: 12 }}>{b.text}</p>}
      <div className="sim">
        <div className="stack">
          {sliders.map(([k, l, min, max, step, f]) => (
            <label className="slider" key={k}>
              <span className="top"><span>{l}</span><b>{f(v[k])}</b></span>
              <input type="range" min={min} max={max} step={step} value={v[k]} onChange={set(k)} />
            </label>
          ))}
          <button type="button" className="btn ghost sm" style={{ alignSelf: 'flex-start' }} onClick={() => setV(base)}>Repor Setembro</button>
        </div>
        <div className="sim-out">
          <div className="sim-row"><span>Litros totais</span><strong>{fmtN(r.litros)} l</strong></div>
          <div className="sim-row"><span>Facturação</span><strong>{fmtKz(r.fact)}</strong></div>
          <div className="sim-row"><span>Margem combustível ({fmtN(r.comb / (r.litros || 1), 2)} Kz/l)</span><strong>{fmtKz(r.comb)}</strong></div>
          <div className="sim-row"><span>Margem loja, lubrificantes e serviços</span><strong>{fmtKz(r.naoComb)}</strong></div>
          <div className="sim-row"><span>Perdas de stock</span><strong style={{ color: r.perdas ? 'var(--pg-red)' : undefined }}>{r.perdas ? '−' : ''}{fmtKz(r.perdas)}</strong></div>
          <div className="sim-row"><span>Custos operacionais</span><strong>−{fmtKz(v.custos * 1e6)}</strong></div>
          <motion.div className={`sim-big ${r.res < 0 ? 'neg' : ''}`} layout>
            <div className="small" style={{ opacity: .8 }}>Resultado operacional</div>
            <motion.div className="v" key={Math.round(r.res / 1e4)} initial={{ scale: 1.08 }} animate={{ scale: 1 }}>{fmtKz(r.res)}</motion.div>
            <div className="small" style={{ opacity: .8 }}>{fmtN((r.res / r.fact) * 100, 1)} Kz por cada 100 Kz facturados</div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

function Generator({ b }) {
  const [l, setL] = useState(15), [p, setP] = useState(400), [m, setM] = useState(1000), [h, setH] = useState(6)
  const custoH = l * p + m
  const mes = custoH * h * 31
  return (
    <section>
      <Title>{b.title}</Title>
      <div className="sim">
        <div className="stack">
          {[[l, setL, 'Consumo (l/h)', 5, 40, 1, (x) => x + ' l/h'], [p, setP, 'Custo do gasóleo (Kz/l)', 300, 500, 5, (x) => x + ' Kz/l'],
            [m, setM, 'Manutenção (Kz/h)', 0, 4000, 100, (x) => fmtN(x) + ' Kz/h'], [h, setH, 'Horas de gerador por dia', 0, 24, 0.5, (x) => fmtN(x, 1) + ' h']].map(([val, fn, lab, min, max, st, f]) => (
            <label className="slider" key={lab}>
              <span className="top"><span>{lab}</span><b>{f(val)}</b></span>
              <input type="range" min={min} max={max} step={st} value={val} onChange={(e) => fn(Number(e.target.value))} />
            </label>
          ))}
        </div>
        <div className="sim-out">
          <div className="sim-row"><span>Custo por hora</span><strong>{fmtN(custoH)} Kz</strong></div>
          <div className="sim-row"><span>Custo por dia</span><strong>{fmtN(custoH * h)} Kz</strong></div>
          <div className="sim-big"><div className="small" style={{ opacity: .8 }}>Custo num mês de 31 dias</div><div className="v">{fmtKz(mes)}</div></div>
          <p className="small muted">Cada hora a menos de gerador por dia poupa {fmtKz(custoH * 31)} por mês.</p>
        </div>
      </div>
    </section>
  )
}

// Pareto: barras ordenadas + percentagem acumulada
function Pareto({ b }) {
  const total = b.items.reduce((t, x) => t + x.v, 0)
  const max = Math.max(...b.items.map((x) => x.v))
  let acc = 0
  return (
    <section className="chart">
      <h3 style={{ marginBottom: 6 }}>{b.title}</h3>
      {b.caption && <p className="small muted" style={{ marginBottom: 12 }}>{b.caption}</p>}
      <div className="pareto">
        {b.items.map((it, i) => {
          acc += it.v
          const cum = (acc / total) * 100
          const top = cum <= (b.cut || 85) + 0.01
          return (
            <div className="pcol" key={i}>
              <motion.span className="pcum" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: .4 + i * .15 }}>{fmtN(cum, 1)}%</motion.span>
              <div className="parea">
                <motion.div className={`pbar ${top ? 'top' : ''}`} initial={{ height: 0 }} whileInView={{ height: `${(it.v / max) * 100}%` }} viewport={{ once: true }} transition={{ duration: .6, delay: i * .12 }}>
                  <span>{fmtN(it.v)}</span>
                </motion.div>
              </div>
              <span className="plab">{it.l}</span>
            </div>
          )
        })}
      </div>
      {b.note && <p className="foot" style={{ fontSize: '.95rem', color: 'var(--petrol)', fontWeight: 600 }}>{b.note}</p>}
    </section>
  )
}

function Slider({ label, value, set, min, max, step = 1, fmt = (x) => fmtN(x) }) {
  return (
    <label className="slider">
      <span className="top"><span>{label}</span><b>{fmt(value)}</b></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} />
    </label>
  )
}
function Out({ rows, big, bigLabel, tone, note }) {
  return (
    <div className="sim-out">
      {rows.map(([l, v], i) => <div className="sim-row" key={i}><span>{l}</span><strong>{v}</strong></div>)}
      <motion.div className={`sim-big ${tone === 'red' ? 'neg' : ''}`} style={tone === 'amber' ? { background: 'var(--amber)' } : tone === 'green' ? { background: 'var(--pg-green)' } : undefined} layout>
        <div className="small" style={{ opacity: .85 }}>{bigLabel}</div>
        <motion.div className="v" key={String(big)} initial={{ scale: 1.08 }} animate={{ scale: 1 }}>{big}</motion.div>
      </motion.div>
      {note && <p className="small muted">{note}</p>}
    </div>
  )
}

// Calculadoras interactivas (Dias 2 e 3)
function Calc({ b }) {
  const k = b.kind
  const d = b.defaults || {}
  const [a, setA] = useState(d.a ?? 0), [c, setC] = useState(d.c ?? 0), [e, setE] = useState(d.e ?? 0), [f, setF] = useState(d.f ?? 0)
  let body
  if (k === 'equilibrio') {
    // a = litros, c = custos (M Kz), e = margem não-combustível (M Kz), f = margem comb. (M Kz)
    const eq = ((c - e) * 1e6) / a, real = (f * 1e6) / a, folga = real - eq
    body = <>
      <div className="stack">
        <Slider label="Litros vendidos" value={a} set={setA} min={100000} max={800000} step={5000} fmt={(x) => fmtN(x) + ' l'} />
        <Slider label="Custos operacionais" value={c} set={setC} min={5} max={25} step={0.1} fmt={(x) => fmtN(x, 1) + ' M Kz'} />
        <Slider label="Margem não-combustível" value={e} set={setE} min={0} max={15} step={0.1} fmt={(x) => fmtN(x, 2) + ' M Kz'} />
        <Slider label="Margem do combustível" value={f} set={setF} min={2} max={25} step={0.1} fmt={(x) => fmtN(x, 2) + ' M Kz'} />
      </div>
      <Out rows={[['Custo operacional por litro', fmtN((c * 1e6) / a, 1) + ' Kz/l'], ['Margem real do combustível', fmtN(real, 1) + ' Kz/l'], ['Loja e serviços pagam', fmtN((e * 1e6) / a, 1) + ' Kz/l']]}
        bigLabel="Margem de equilíbrio do combustível" big={fmtN(eq, 1) + ' Kz/l'} tone={folga >= 0 ? 'green' : 'red'}
        note={folga >= 0 ? `Folga de +${fmtN(folga, 1)} Kz/l sobre o equilíbrio.` : `Faltam ${fmtN(-folga, 1)} Kz/l para cobrir os custos.`} />
    </>
  } else if (k === 'semaforo') {
    // a = meta, c = realizado, e = 1 se for custo (quanto menos melhor)
    const dev = a ? ((c - a) / a) * 100 : 0
    const unfav = e ? dev : -dev
    const tone = unfav <= 2 ? 'green' : unfav <= 5 ? 'amber' : 'red'
    const name = { green: 'Verde', amber: 'Amarelo', red: 'Vermelho' }[tone]
    body = <>
      <div className="stack">
        <Slider label="Meta" value={a} set={setA} min={b.min ?? 0} max={b.max ?? 1000000} step={b.step ?? 1000} fmt={(x) => fmtN(x) + (b.unit || '')} />
        <Slider label="Realizado" value={c} set={setC} min={b.min ?? 0} max={b.max ?? 1000000} step={b.step ?? 1000} fmt={(x) => fmtN(x) + (b.unit || '')} />
        <div className="segmented" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <button type="button" aria-pressed={!e} onClick={() => setE(0)}>Quanto mais, melhor</button>
          <button type="button" aria-pressed={!!e} onClick={() => setE(1)}>Custo: quanto menos, melhor</button>
        </div>
      </div>
      <Out rows={[['Desvio', (c - a >= 0 ? '+' : '') + fmtN(c - a) + (b.unit || '')], ['Desvio %', (dev >= 0 ? '+' : '') + fmtN(dev, 1) + '%'], ['Leitura', unfav > 0 ? 'Desfavorável' : 'Favorável']]}
        bigLabel="Estado do semáforo" big={name} tone={tone} note="Verde: até 2% desfavorável · Amarelo: 2% a 5% · Vermelho: mais de 5%." />
    </>
  } else if (k === 'encomenda') {
    // a = litros/mês, c = dias de reposição, e = dias de segurança, f = capacidade do tanque
    const dia = a / 31, pe = dia * (c + e)
    body = <>
      <div className="stack">
        <Slider label="Litros vendidos no mês" value={a} set={setA} min={50000} max={600000} step={5000} fmt={(x) => fmtN(x) + ' l'} />
        <Slider label="Dias de reposição" value={c} set={setC} min={0.5} max={6} step={0.5} fmt={(x) => fmtN(x, 1) + ' dias'} />
        <Slider label="Dias de segurança" value={e} set={setE} min={0} max={5} step={0.5} fmt={(x) => fmtN(x, 1) + ' dias'} />
        <Slider label="Capacidade do tanque" value={f} set={setF} min={10000} max={120000} step={5000} fmt={(x) => fmtN(x) + ' l'} />
      </div>
      <Out rows={[['Venda média diária', fmtN(dia) + ' l/dia'], ['Cobertura máxima do tanque', fmtN(f / dia, 1) + ' dias']]}
        bigLabel="Ponto de encomenda" big={fmtN(Math.round(pe / 100) * 100) + ' l'} tone={pe > f ? 'red' : undefined}
        note={pe > f ? 'O ponto de encomenda é maior do que o tanque: é preciso mais entregas ou mais capacidade.' : 'Quando a medição da manhã fica abaixo deste valor, o pedido já devia ter saído.'} />
    </>
  } else if (k === 'ruptura') {
    // a = litros/mês do produto, c = horas de ruptura, e = margem Kz/l
    const lh = a / 31 / 24, l = lh * c
    body = <>
      <div className="stack">
        <Slider label="Litros vendidos no mês (produto)" value={a} set={setA} min={50000} max={600000} step={5000} fmt={(x) => fmtN(x) + ' l'} />
        <Slider label="Horas de ruptura" value={c} set={setC} min={0} max={120} step={1} fmt={(x) => x + ' h'} />
        <Slider label="Margem por litro" value={e} set={setE} min={10} max={40} step={0.5} fmt={(x) => fmtN(x, 1) + ' Kz/l'} />
      </div>
      <Out rows={[['Ritmo de venda', fmtN(lh) + ' l/hora'], ['Litros não vendidos', fmtN(l) + ' l']]}
        bigLabel="Margem perdida" big={fmtKz(l * e)} tone={c > 12 ? 'red' : c > 4 ? 'amber' : 'green'} note="Não inclui as vendas perdidas na loja enquanto a pista está parada." />
    </>
  } else if (k === 'volmix') {
    // a = litros orçados, c = margem/l orçada, e = litros reais, f = margem/l real
    const vol = (e - a) * c, mix = e * (f - c)
    body = <>
      <div className="stack">
        <Slider label="Litros orçados" value={a} set={setA} min={100000} max={800000} step={5000} fmt={(x) => fmtN(x) + ' l'} />
        <Slider label="Margem orçada por litro" value={c} set={setC} min={15} max={25} step={0.001} fmt={(x) => fmtN(x, 3) + ' Kz/l'} />
        <Slider label="Litros reais" value={e} set={setE} min={100000} max={800000} step={5000} fmt={(x) => fmtN(x) + ' l'} />
        <Slider label="Margem real por litro" value={f} set={setF} min={15} max={25} step={0.001} fmt={(x) => fmtN(x, 3) + ' Kz/l'} />
      </div>
      <Out rows={[['Efeito volume', (vol >= 0 ? '+' : '') + fmtN(vol) + ' Kz'], ['Efeito mix', (mix >= 0 ? '+' : '') + fmtN(mix) + ' Kz'], ['Efeito dominante', Math.abs(vol) >= Math.abs(mix) ? 'Volume' : 'Mix']]}
        bigLabel="Desvio total da margem" big={(vol + mix >= 0 ? '+' : '') + fmtN(vol + mix) + ' Kz'} tone={vol + mix < 0 ? 'red' : 'green'}
        note="Volume = (litros reais − orçados) × margem orçada/l · Mix = litros reais × (margem real/l − orçada/l)." />
    </>
  } else if (k === 'gut') {
    const items = b.items || []
    return <GutBoard b={b} items={items} />
  }
  return (
    <section>
      <Title>{b.title}</Title>
      {b.text && <p className="muted" style={{ marginBottom: 12 }}>{b.text}</p>}
      <div className="sim">{body}</div>
    </section>
  )
}

function GutBoard({ b, items }) {
  const [rows, setRows] = useState(items.map((x) => ({ ...x })))
  const set = (i, key) => (e) => { const r = [...rows]; r[i] = { ...r[i], [key]: Number(e.target.value) }; setRows(r) }
  const ranked = [...rows].map((r, i) => ({ ...r, i, s: r.g * r.u * r.t })).sort((x, y) => y.s - x.s)
  return (
    <section>
      <Title>{b.title}</Title>
      {b.text && <p className="muted" style={{ marginBottom: 12 }}>{b.text}</p>}
      <div className="gut">
        {ranked.map((r, pos) => (
          <motion.div layout key={r.i} className="gut-row" transition={{ type: 'spring', stiffness: 350, damping: 30 }}>
            <span className="gut-pos">{ranked.findIndex((x) => x.s === r.s) + 1}.º</span>
            <span className="gut-name">{r.l}</span>
            {['g', 'u', 't'].map((key) => (
              <label key={key} className="gut-sel"><span>{key.toUpperCase()}</span>
                <select value={r[key]} onChange={set(r.i, key)} aria-label={`${key.toUpperCase()} de ${r.l}`}>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select>
              </label>
            ))}
            <span className="gut-score">{r.s}</span>
          </motion.div>
        ))}
      </div>
      <p className="foot">G = Gravidade · U = Urgência · T = Tendência (1 a 5). Mude as notas e veja a ordem mudar.</p>
    </section>
  )
}

const MAP = { intro: Intro, cards: Cards, message: Message, kpis: Kpis, table: Table, compare: Compare, formula: Formula, callout: Callout, list: List,
  steps6: Steps6, bars: Bars, waterfall: Waterfall, split: Split, glossary: Glossary, exercise: Exercise, reflect: Reflect, deliverable: Deliverable,
  simulator: Simulator, generator: Generator, pareto: Pareto, calc: Calc }

export const BLOCK_TYPES = Object.keys(MAP)

export function Blocks({ blocks = [] }) {
  return (
    <div className="blocks">
      {blocks.map((b, i) => {
        const C = MAP[b.t]
        if (!C) return <div key={i} className="callout warn">Bloco desconhecido: {String(b.t)}</div>
        return <C key={i} b={b} />
      })}
    </div>
  )
}
