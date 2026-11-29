import { useEffect, useMemo, useState } from 'react'
import { Plus, Save, Trash2, Upload, Search } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { toast, Modal } from '../components/ui'
import { Header, NoCourse, useDays, DaySelect } from './common'

const EMPTY = { kind: 'estudo', audience: 'todos', topic: '', prompt: '', options: ['', '', '', ''], correct: 0, explanation: '', active: true, sort: 0 }
const KIND = { sessao: 'Sessão ao vivo', estudo: 'Estudo' }
const AUD = { todos: 'Todos', gestor: 'Gestores', rtm: 'RTMs' }

export default function Perguntas({ course }) {
  const [days] = useDays(course?.id)
  const [dayId, setDayId] = useState('')
  const [rows, setRows] = useState([])
  const [filter, setFilter] = useState('todas')
  const [q, setQ] = useState('')
  const [edit, setEdit] = useState(null)
  const [imp, setImp] = useState(null)

  useEffect(() => { if (days.length && !days.find((d) => d.id === dayId)) setDayId(days[0].id) }, [days]) // eslint-disable-line
  const load = async () => {
    if (!dayId) return
    const { data } = await supabase.from('ap_questions').select('*').eq('day_id', dayId).order('kind').order('sort').order('created_at')
    setRows(data || [])
  }
  useEffect(() => { load() }, [dayId]) // eslint-disable-line
  const shown = useMemo(() => rows.filter((r) => (filter === 'todas' || r.kind === filter) && (r.prompt + ' ' + (r.topic || '')).toLowerCase().includes(q.toLowerCase())), [rows, filter, q])

  if (!course) return <NoCourse />

  async function save(e) {
    e.preventDefault()
    const opts = edit.options.map((o) => o.trim()).filter(Boolean)
    if (opts.length < 2) return toast('Indique pelo menos duas opções')
    if (edit.correct >= opts.length) return toast('Escolha a opção correcta')
    const { id, created_at, ...f } = { ...edit, options: opts, day_id: dayId, sort: Number(edit.sort) || 0 } // eslint-disable-line
    const { error } = id ? await supabase.from('ap_questions').update(f).eq('id', id) : await supabase.from('ap_questions').insert(f)
    if (error) return toast(error.message)
    toast('Pergunta guardada'); setEdit(null); load()
  }
  async function remove(r) {
    if (!confirm('Apagar esta pergunta de forma definitiva?')) return
    const { error } = await supabase.from('ap_questions').delete().eq('id', r.id)
    if (error) toast(error.message); else load()
  }
  async function toggle(r) {
    await supabase.from('ap_questions').update({ active: !r.active }).eq('id', r.id); load()
  }
  async function doImport() {
    try {
      const list = JSON.parse(imp)
      const items = list.map((x, i) => ({ day_id: dayId, kind: x.kind || 'estudo', audience: x.audience || 'todos', topic: x.topic || null, prompt: x.prompt,
        options: x.options, correct: Number(x.correct), explanation: x.explanation || null, sort: x.sort ?? i }))
      if (items.some((x) => !x.prompt || !Array.isArray(x.options) || x.options.length < 2 || isNaN(x.correct))) throw new Error('Cada pergunta precisa de prompt, options e correct')
      const { error } = await supabase.from('ap_questions').insert(items)
      if (error) throw error
      toast(`${items.length} perguntas importadas`); setImp(null); load()
    } catch (e) { toast(e.message) }
  }

  const count = (k) => rows.filter((r) => r.kind === k).length
  return (
    <div className="stack" style={{ gap: 16 }}>
      <Header title="Perguntas" sub="Sessão ao vivo: libertadas pelo formador. Estudo: sorteadas em rondas diferentes para cada participante.">
        <DaySelect days={days} value={dayId} onChange={setDayId} />
        <button className="btn ghost" onClick={() => setImp('[\n  {"kind":"estudo","audience":"todos","topic":"Tema","prompt":"Pergunta?","options":["A","B","C","D"],"correct":0,"explanation":"Porquê."}\n]')}><Upload size={18} />Importar</button>
        <button className="btn" onClick={() => setEdit({ ...EMPTY })}><Plus size={18} />Nova</button>
      </Header>
      <div className="row">
        {[['todas', `Todas (${rows.length})`], ['sessao', `Sessão ao vivo (${count('sessao')})`], ['estudo', `Estudo (${count('estudo')})`]].map(([k, l]) =>
          <button key={k} className={`btn sm ${filter === k ? '' : 'ghost'}`} onClick={() => setFilter(k)}>{l}</button>)}
        <div className="spacer" />
        <label className="row"><Search size={16} className="muted" /><input className="input" placeholder="Procurar" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Procurar perguntas" /></label>
      </div>
      <div className="panel">
        {shown.map((r) => (
          <div className="list-row" key={r.id} style={{ alignItems: 'flex-start', opacity: r.active ? 1 : .5 }}>
            <div style={{ flex: 1 }}>
              <div className="row" style={{ gap: 6, marginBottom: 4 }}>
                <span className={`tag ${r.kind === 'sessao' ? 'red' : 'green'}`}>{KIND[r.kind]}</span><span className="tag">{AUD[r.audience]}</span>{r.topic && <span className="tag">{r.topic}</span>}
              </div>
              <strong>{r.prompt}</strong>
              <div className="small muted">Certa: {String.fromCharCode(65 + r.correct)}. {r.options[r.correct]}</div>
            </div>
            <button className="btn sm ghost" onClick={() => toggle(r)}>{r.active ? 'Desactivar' : 'Activar'}</button>
            <button className="btn sm ghost" onClick={() => setEdit({ ...r, options: [...r.options, '', ''].slice(0, Math.max(4, r.options.length)) })}>Editar</button>
            <button className="btn sm ghost" onClick={() => remove(r)} aria-label="Apagar"><Trash2 size={15} /></button>
          </div>
        ))}
        {!shown.length && <p className="muted">Sem perguntas.</p>}
      </div>

      <Modal open={!!edit} onClose={() => setEdit(null)} label="Pergunta">
        {edit && (
          <form className="stack" onSubmit={save}>
            <h2>{edit.id ? 'Editar pergunta' : 'Nova pergunta'}</h2>
            <div className="grid2">
              <div className="field"><label>Tipo</label><select className="select" value={edit.kind} onChange={(e) => setEdit({ ...edit, kind: e.target.value })}>{Object.entries(KIND).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
              <div className="field"><label>Para</label><select className="select" value={edit.audience} onChange={(e) => setEdit({ ...edit, audience: e.target.value })}>{Object.entries(AUD).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
            </div>
            <div className="field"><label>Tema</label><input className="input" value={edit.topic || ''} onChange={(e) => setEdit({ ...edit, topic: e.target.value })} /></div>
            <div className="field"><label>Pergunta</label><textarea className="textarea" required value={edit.prompt} onChange={(e) => setEdit({ ...edit, prompt: e.target.value })} /></div>
            <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="small muted" style={{ fontWeight: 600, marginBottom: 6 }}>Opções (marque a correcta)</legend>
              {edit.options.map((o, i) => (
                <label key={i} className="row" style={{ flexWrap: 'nowrap' }}>
                  <input type="radio" name="correct" checked={edit.correct === i} onChange={() => setEdit({ ...edit, correct: i })} aria-label={`Opção ${String.fromCharCode(65 + i)} correcta`} />
                  <b>{String.fromCharCode(65 + i)}</b>
                  <input className="input" style={{ flex: 1 }} value={o} onChange={(e) => { const op = [...edit.options]; op[i] = e.target.value; setEdit({ ...edit, options: op }) }} />
                </label>
              ))}
              {edit.options.length < 6 && <button type="button" className="btn sm ghost" style={{ alignSelf: 'flex-start' }} onClick={() => setEdit({ ...edit, options: [...edit.options, ''] })}><Plus size={14} />Opção</button>}
            </fieldset>
            <div className="field"><label>Explicação (aparece depois de responder)</label><textarea className="textarea" value={edit.explanation || ''} onChange={(e) => setEdit({ ...edit, explanation: e.target.value })} /></div>
            <div className="field"><label>Ordem</label><input className="input" type="number" value={edit.sort} onChange={(e) => setEdit({ ...edit, sort: e.target.value })} /></div>
            <button className="btn"><Save size={18} />Guardar</button>
          </form>
        )}
      </Modal>
      <Modal open={imp !== null} onClose={() => setImp(null)} label="Importar perguntas">
        <div className="stack">
          <h2>Importar perguntas</h2>
          <p className="small muted">Cole uma lista em JSON. "correct" é a posição da opção certa, a contar de 0 (A = 0, B = 1…). Útil para colar perguntas novas geradas com IA, depois de as rever.</p>
          <textarea className="textarea json-editor" style={{ minHeight: 260 }} value={imp || ''} onChange={(e) => setImp(e.target.value)} aria-label="JSON" />
          <button className="btn" onClick={doImport}><Upload size={18} />Importar para este dia</button>
        </div>
      </Modal>
    </div>
  )
}
