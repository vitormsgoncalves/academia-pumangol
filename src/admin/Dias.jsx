import { useEffect, useState } from 'react'
import { Plus, Save, Upload, Trash2, ArrowUp, ArrowDown, Eye, Code } from 'lucide-react'
import { supabase, fileUrl } from '../lib/supabase'
import { toast, Modal } from '../components/ui'
import { Blocks } from '../blocks/Blocks'
import { Header, NoCourse, uploadFile, useDays, DaySelect } from './common'

const TEMPLATES = {
  intro: { t: 'intro', kicker: 'Dia X', title: 'Título', text: 'Frase de abertura', question: 'Pergunta orientadora?' },
  message: { t: 'message', title: 'Mensagem central', text: 'Explicação.' },
  kpis: { t: 'kpis', caption: 'Legenda', items: [{ v: '+5,5%', l: 'Indicador', n: 'Nota', tone: 'up' }, { v: '−53%', l: 'Indicador', n: 'Nota', tone: 'down' }] },
  cards: { t: 'cards', title: 'Título', cols: 3, items: [{ icon: 'target', title: 'Cartão', text: 'Texto' }] },
  table: { t: 'table', title: 'Título', cols: ['Coluna A', 'Coluna B'], align: ['l', 'r'], rows: [['a', '1'], ['Total', '1']], total: true, foot: 'Fonte' },
  compare: { t: 'compare', title: 'Título', left: { title: 'Gestor do Posto', icon: 'fuel', rows: [['Tema', 'Texto']] }, right: { title: 'RTM', icon: 'map', rows: [['Tema', 'Texto']] } },
  formula: { t: 'formula', title: 'Título', formula: 'A = B × C', sub: '10 × 2', result: '20', note: '' },
  callout: { t: 'callout', tone: 'info', title: 'Título', text: 'Texto' },
  list: { t: 'list', title: 'Título', numbered: true, items: [{ title: 'Passo', text: 'Texto' }] },
  bars: { t: 'bars', title: 'Título (M Kz)', items: [{ l: 'A', v: 2 }, { l: 'B', v: -1 }] },
  waterfall: { t: 'waterfall', title: 'Ponte', steps: [{ l: 'Início', v: 4, total: true }, { l: 'Variação', v: -1 }, { l: 'Fim', v: 3, total: true }] },
  glossary: { t: 'glossary', title: 'Glossário', items: [{ term: 'Termo', def: 'Definição' }] },
  exercise: { t: 'exercise', audience: 'Gestores', title: 'Exercício', data: 'Dados', tasks: ['Tarefa'], solution: { lines: ['Linha'], decision: 'Decisão' } },
  pareto: { t: 'pareto', title: 'Pareto', caption: '', items: [{ l: 'Causa A', v: 19 }, { l: 'Causa B', v: 12 }, { l: 'Causa C', v: 8 }], cut: 85, note: '' },
  calc: { t: 'calc', kind: 'semaforo', title: 'Calculadora', text: '', defaults: { a: 600000, c: 580000, e: 0 }, unit: ' l', min: 0, max: 800000, step: 5000 },
  reflect: { t: 'reflect', title: 'Reflexão', items: [{ title: 'Pergunta', text: 'Texto' }] },
}
const ICONS = 'flag target users calendar presentation handshake clipboard calculator map split file rocket trending-down trending-up lightbulb layers fuel filter building hash wallet package clock credit-card alert zap lock bar-chart shield search ruler check eye scale pencil book folder radio sparkles trophy gauge info graduation'

export default function Dias({ course }) {
  const [days, reload] = useDays(course?.id)
  const [dayId, setDayId] = useState('')
  const [day, setDay] = useState(null)
  const [sec, setSec] = useState(0)
  const [json, setJson] = useState('')
  const [jsonErr, setJsonErr] = useState('')
  const [mode, setMode] = useState('preview')
  const [busy, setBusy] = useState(false)
  const [delOpen, setDelOpen] = useState(false)

  useEffect(() => { if (days.length && !days.find((d) => d.id === dayId)) setDayId(days[0].id) }, [days]) // eslint-disable-line
  useEffect(() => {
    if (!dayId) return
    supabase.from('ap_days').select('*').eq('id', dayId).single().then(({ data }) => { setDay(data); setSec(0) })
  }, [dayId])
  useEffect(() => { if (day) { setJson(JSON.stringify(day.content?.[sec]?.blocks || [], null, 2)); setJsonErr('') } }, [sec, day?.id]) // eslint-disable-line

  if (!course) return <NoCourse />

  const setField = (k) => (e) => setDay({ ...day, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const content = day?.content || []
  const setContent = (c) => setDay({ ...day, content: c })

  function applyJson(text) {
    setJson(text)
    try {
      const blocks = JSON.parse(text)
      if (!Array.isArray(blocks)) throw new Error('Tem de ser uma lista [ … ] de blocos')
      const c = [...content]; c[sec] = { ...c[sec], blocks }; setContent(c); setJsonErr('')
    } catch (e) { setJsonErr(e.message) }
  }
  function addSection() {
    const c = [...content, { id: 's' + Date.now().toString(36), title: 'Nova secção', icon: 'book', blocks: [] }]
    setContent(c); setSec(c.length - 1); setJson('[]')
  }
  function moveSection(d) {
    const c = [...content]; const j = sec + d; if (j < 0 || j >= c.length) return
    ;[c[sec], c[j]] = [c[j], c[sec]]; setContent(c); setSec(j)
  }
  function removeSection() {
    const c = content.filter((_, i) => i !== sec); setContent(c); setSec(Math.max(0, sec - 1))
  }
  function addBlock(t) {
    const blocks = [...(content[sec]?.blocks || []), structuredClone(TEMPLATES[t])]
    const c = [...content]; c[sec] = { ...c[sec], blocks }; setContent(c); setJson(JSON.stringify(blocks, null, 2)); setMode('json')
  }
  async function save() {
    if (jsonErr) { toast('Corrija o JSON antes de guardar'); return }
    setBusy(true)
    const { id, created_at, course_id, ...fields } = day // eslint-disable-line
    fields.number = Number(fields.number)
    const { error } = await supabase.from('ap_days').update(fields).eq('id', id)
    setBusy(false)
    if (error) toast(error.message); else { toast('Dia guardado'); reload() }
  }
  async function newDay() {
    const n = (days.at(-1)?.number || 0) + 1
    const { data, error } = await supabase.from('ap_days').insert({ course_id: course.id, number: n, title: `Dia ${n}` }).select().single()
    if (error) return toast(error.message)
    await reload(); setDayId(data.id)
  }
  async function uploadPdf(e) {
    const file = e.target.files?.[0]; if (!file) return
    setBusy(true)
    try {
      const path = await uploadFile(file, `courses/${course.id}/days/${day.id}`)
      await supabase.from('ap_days').update({ pdf_path: path }).eq('id', day.id)
      setDay({ ...day, pdf_path: path }); toast('PDF carregado')
    } catch (er) { toast(er.message) } finally { setBusy(false); e.target.value = '' }
  }
  async function deleteDay() {
    const { error } = await supabase.from('ap_days').delete().eq('id', day.id)
    setDelOpen(false)
    if (error) return toast(error.message)
    toast('Dia apagado'); setDay(null); setDayId(''); reload()
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
      <Header title="Dias e conteúdo" sub="Slides em PDF, conteúdo interactivo e dados de cada dia.">
        <DaySelect days={days} value={dayId} onChange={setDayId} />
        <button className="btn ghost" onClick={newDay}><Plus size={18} />Novo dia</button>
      </Header>
      {day && (
        <>
          <div className="panel stack">
            <div className="grid3">
              <div className="field"><label>Número</label><input className="input" type="number" min={1} value={day.number} onChange={setField('number')} /></div>
              <div className="field" style={{ gridColumn: 'span 2' }}><label>Título</label><input className="input" value={day.title} onChange={setField('title')} /></div>
            </div>
            <div className="grid2">
              <div className="field"><label>Pergunta orientadora</label><input className="input" value={day.guiding_question || ''} onChange={setField('guiding_question')} /></div>
              <div className="field"><label>Conteúdos (resumo)</label><input className="input" value={day.subtitle || ''} onChange={setField('subtitle')} /></div>
              <div className="field"><label>Duração</label><input className="input" value={day.duration || ''} onChange={setField('duration')} /></div>
              <div className="field"><label>Entregável</label><input className="input" value={day.deliverable || ''} onChange={setField('deliverable')} /></div>
            </div>
            <div className="row">
              <label className="row"><input type="checkbox" checked={!!day.published} onChange={setField('published')} /> Visível aos participantes</label>
              <div className="spacer" />
              {day.pdf_path ? <a className="small" href={fileUrl(day.pdf_path)} target="_blank" rel="noreferrer">Ver PDF actual</a> : <span className="tag red">Sem PDF</span>}
              <label className="btn ghost sm"><Upload size={15} />{day.pdf_path ? 'Substituir PDF' : 'Carregar PDF'}<input type="file" accept="application/pdf" hidden onChange={uploadPdf} /></label>
              <button className="btn ghost sm" onClick={() => setDelOpen(true)}><Trash2 size={15} />Apagar dia</button>
            </div>
          </div>

          <div className="panel stack">
            <div className="row">
              <h3 style={{ flex: 1 }}>Conteúdo interactivo</h3>
              <button className="btn sm ghost" onClick={addSection}><Plus size={15} />Secção</button>
            </div>
            <div className="row" style={{ gap: 6 }}>
              {content.map((s, i) => <button key={s.id} className={`btn sm ${i === sec ? '' : 'ghost'}`} onClick={() => setSec(i)}>{i + 1}. {s.title}</button>)}
            </div>
            {content[sec] && (
              <>
                <div className="grid3">
                  <div className="field"><label>Título da secção</label><input className="input" value={content[sec].title} onChange={(e) => { const c = [...content]; c[sec] = { ...c[sec], title: e.target.value }; setContent(c) }} /></div>
                  <div className="field"><label>Ícone</label><select className="select" value={content[sec].icon} onChange={(e) => { const c = [...content]; c[sec] = { ...c[sec], icon: e.target.value }; setContent(c) }}>{ICONS.split(' ').map((x) => <option key={x}>{x}</option>)}</select></div>
                  <div className="row" style={{ alignItems: 'flex-end' }}>
                    <button className="btn icon ghost" onClick={() => moveSection(-1)} aria-label="Subir"><ArrowUp size={16} /></button>
                    <button className="btn icon ghost" onClick={() => moveSection(1)} aria-label="Descer"><ArrowDown size={16} /></button>
                    <button className="btn icon ghost" onClick={removeSection} aria-label="Remover secção"><Trash2 size={16} /></button>
                  </div>
                </div>
                <div className="row" style={{ gap: 6 }}>
                  <span className="small muted">Adicionar bloco:</span>
                  {Object.keys(TEMPLATES).map((t) => <button key={t} className="btn sm ghost" onClick={() => addBlock(t)}>{t}</button>)}
                </div>
                <div className="row">
                  <button className={`btn sm ${mode === 'preview' ? '' : 'ghost'}`} onClick={() => setMode('preview')}><Eye size={15} />Pré-visualizar</button>
                  <button className={`btn sm ${mode === 'json' ? '' : 'ghost'}`} onClick={() => setMode('json')}><Code size={15} />Editar blocos (JSON)</button>
                </div>
                {mode === 'json' ? (
                  <div className="grid2" style={{ alignItems: 'start' }}>
                    <div className="field">
                      <textarea className="textarea json-editor" value={json} onChange={(e) => applyJson(e.target.value)} spellCheck={false} aria-label="Blocos em JSON" />
                      {jsonErr && <span className="tag red">{jsonErr}</span>}
                    </div>
                    <div style={{ maxHeight: 600, overflow: 'auto', background: 'var(--paper)', padding: 12, borderRadius: 12 }}><Blocks blocks={content[sec].blocks} /></div>
                  </div>
                ) : <div style={{ background: 'var(--paper)', padding: 16, borderRadius: 12 }}><Blocks blocks={content[sec].blocks} /></div>}
              </>
            )}
          </div>
          <div className="row" style={{ position: 'sticky', bottom: 12 }}>
            <button className="btn" onClick={save} disabled={busy}><Save size={18} />Guardar dia</button>
          </div>
        </>
      )}
      <Modal open={delOpen} onClose={() => setDelOpen(false)} label="Apagar dia">
        <div className="stack"><h2>Apagar este dia?</h2><p>Apaga de forma definitiva o conteúdo, as perguntas e as sessões deste dia.</p>
          <div className="row"><button className="btn danger" onClick={deleteDay}>Apagar definitivamente</button><button className="btn ghost" onClick={() => setDelOpen(false)}>Cancelar</button></div></div>
      </Modal>
    </div>
  )
}
