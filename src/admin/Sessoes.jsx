import { useEffect, useState } from 'react'
import { Plus, Save, Play, Pause, SkipForward, Square, RotateCcw, Monitor, DoorOpen, Trash2, Eye } from 'lucide-react'
import { supabase, rpc } from '../lib/supabase'
import { toast, Modal, fmtN } from '../components/ui'
import { Header, NoCourse, useDays, DaySelect } from './common'

const STATUS = { preparada: ['Preparada', ''], espera: ['Aberta (à espera)', 'green'], a_decorrer: ['A decorrer', 'red'], pausa: ['Em pausa', ''], terminada: ['Terminada', ''] }

export default function Sessoes({ course }) {
  const [days] = useDays(course?.id)
  const [dayId, setDayId] = useState('')
  const [sessions, setSessions] = useState([])
  const [questions, setQuestions] = useState([])
  const [edit, setEdit] = useState(null)

  useEffect(() => { if (days.length && !days.find((d) => d.id === dayId)) setDayId(days[0].id) }, [days]) // eslint-disable-line
  const load = async () => {
    if (!dayId) return
    const [s, q] = await Promise.all([
      supabase.from('ap_live_sessions').select('*').eq('day_id', dayId).order('created_at', { ascending: false }),
      supabase.from('ap_questions').select('id, prompt, kind, audience, topic, sort, active').eq('day_id', dayId).order('kind').order('sort'),
    ])
    setSessions(s.data || []); setQuestions(q.data || [])
  }
  useEffect(() => {
    load()
    const ch = supabase.channel('adm-sess-' + dayId).on('postgres_changes', { event: '*', schema: 'public', table: 'ap_live_sessions', filter: `day_id=eq.${dayId}` }, load).subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [dayId]) // eslint-disable-line

  if (!course) return <NoCourse />

  async function act(s, action) {
    if (action === 'repor' && !confirm('Repor apaga todas as respostas desta sessão. Continuar?')) return
    if (['abrir', 'iniciar'].includes(action)) {
      const other = sessions.find((x) => x.id !== s.id && ['espera', 'a_decorrer', 'pausa'].includes(x.status))
      if (other) return toast('Já há outra sessão aberta neste dia. Termine-a primeiro.')
    }
    try { await rpc('ap_admin_live', { p_session: s.id, p_action: action }); load() } catch (e) { toast(e.message) }
  }
  async function save(e) {
    e.preventDefault()
    if (!edit.question_ids.length) return toast('Escolha pelo menos uma pergunta')
    const f = { title: edit.title, question_ids: edit.question_ids, duration_minutes: Number(edit.duration_minutes), reveal_seconds: Number(edit.reveal_seconds), auto_advance: !!edit.auto_advance, day_id: dayId }
    const { error } = edit.id ? await supabase.from('ap_live_sessions').update(f).eq('id', edit.id) : await supabase.from('ap_live_sessions').insert(f)
    if (error) return toast(error.message)
    toast('Sessão guardada'); setEdit(null); load()
  }
  async function remove(s) {
    if (!confirm('Apagar esta sessão e as respostas de forma definitiva?')) return
    await supabase.from('ap_live_sessions').delete().eq('id', s.id); load()
  }
  const perQ = (s) => (Number(s.duration_minutes) * 60) / Math.max(1, s.question_ids.length)

  return (
    <div className="stack" style={{ gap: 16 }}>
      <Header title="Sessões ao vivo" sub="Defina quantos minutos dura a sessão: a plataforma divide o tempo pelas perguntas e avança sozinha.">
        <DaySelect days={days} value={dayId} onChange={setDayId} />
        <button className="btn" onClick={() => setEdit({ title: 'Questionário', question_ids: questions.filter((q) => q.kind === 'sessao' && q.active).map((q) => q.id), duration_minutes: 10, reveal_seconds: 6, auto_advance: false })}><Plus size={18} />Nova sessão</button>
      </Header>
      {sessions.map((s) => {
        const [lab, tone] = STATUS[s.status]
        const open = ['espera', 'a_decorrer', 'pausa'].includes(s.status)
        return (
          <div className="panel stack" key={s.id} style={{ borderColor: open ? 'var(--pg-red)' : undefined }}>
            <div className="row">
              <div style={{ flex: 1 }}>
                <h3>{s.title}</h3>
                <div className="small muted">{s.question_ids.length} perguntas · {fmtN(perQ(s))} s para responder a cada uma · {s.auto_advance ? `avança sozinha (${s.reveal_seconds} s de resultado)` : 'pausa entre perguntas: o formador avança'}</div>
              </div>
              <span className={`tag ${tone}`}>{lab}</span>
            </div>
            <div className="row" style={{ gap: 8 }}>
              {s.status === 'preparada' && <button className="btn sm" onClick={() => act(s, 'abrir')}><DoorOpen size={15} />Libertar (sala de espera)</button>}
              {['preparada', 'espera'].includes(s.status) && <button className="btn sm leaf" onClick={() => act(s, 'iniciar')}><Play size={15} />Iniciar agora</button>}
              {s.status === 'a_decorrer' && <button className="btn sm ghost" onClick={() => act(s, 'pausar')}><Pause size={15} />Pausar</button>}
              {s.status === 'pausa' && <button className="btn sm leaf" onClick={() => act(s, 'retomar')}><Play size={15} />Retomar</button>}
              {['a_decorrer', 'pausa'].includes(s.status) && <button className="btn sm ghost" onClick={() => act(s, 'revelar')}><Eye size={15} />Mostrar resposta já</button>}
              {['a_decorrer', 'pausa'].includes(s.status) && <button className="btn sm leaf" onClick={() => act(s, 'avancar')}><SkipForward size={15} />Próxima pergunta</button>}
              {open && <button className="btn sm danger" onClick={() => act(s, 'terminar')}><Square size={15} />Terminar</button>}
              <a className="btn sm ghost" href={`#/ecra/${s.id}`} target="_blank" rel="noreferrer"><Monitor size={15} />Ecrã do formador</a>
              {!open && <button className="btn sm ghost" onClick={() => setEdit({ ...s })}>Editar</button>}
              {s.status !== 'preparada' && <button className="btn sm ghost" onClick={() => act(s, 'repor')}><RotateCcw size={15} />Repor</button>}
              {!open && <button className="btn sm ghost" onClick={() => remove(s)} aria-label="Apagar"><Trash2 size={15} /></button>}
            </div>
          </div>
        )
      })}
      {!sessions.length && <div className="empty">Ainda não há sessões para este dia.</div>}

      <Modal open={!!edit} onClose={() => setEdit(null)} label="Sessão">
        {edit && (
          <form className="stack" onSubmit={save}>
            <h2>{edit.id ? 'Editar sessão' : 'Nova sessão'}</h2>
            <div className="field"><label>Título</label><input className="input" value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></div>
            <div className="field">
              <label>Entre perguntas</label>
              <div className="segmented" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <button type="button" aria-pressed={!edit.auto_advance} onClick={() => setEdit({ ...edit, auto_advance: false })}><Pause size={18} />Pausa: eu avanço</button>
                <button type="button" aria-pressed={!!edit.auto_advance} onClick={() => setEdit({ ...edit, auto_advance: true })}><SkipForward size={18} />Avança sozinha</button>
              </div>
            </div>
            <div className="grid2">
              <div className="field"><label>Tempo total das respostas (minutos)</label><input className="input" type="number" min={1} step={0.5} value={edit.duration_minutes} onChange={(e) => setEdit({ ...edit, duration_minutes: e.target.value })} /></div>
              {edit.auto_advance && <div className="field"><label>Segundos a mostrar o resultado</label><input className="input" type="number" min={0} max={60} value={edit.reveal_seconds} onChange={(e) => setEdit({ ...edit, reveal_seconds: e.target.value })} /></div>}
            </div>
            <div className="callout"><div>
              <strong>{edit.auto_advance ? fmtN(Math.max(5, perQ(edit) - edit.reveal_seconds)) : fmtN(perQ(edit))} segundos para responder a cada pergunta</strong>
              <p className="small">{edit.auto_advance
                ? `Depois mostra a resposta certa e a distribuição durante ${edit.reveal_seconds} s e passa sozinha à seguinte.`
                : 'Quando o tempo acaba, todos vêem a resposta certa, a explicação e a distribuição. A sessão fica parada até carregar em "Próxima pergunta", para poder comentar.'}</p>
            </div></div>
            <div className="row"><strong style={{ flex: 1 }}>Perguntas ({edit.question_ids.length})</strong>
              <button type="button" className="btn sm ghost" onClick={() => setEdit({ ...edit, question_ids: questions.filter((q) => q.kind === 'sessao' && q.active).map((q) => q.id) })}>Só “sessão”</button>
              <button type="button" className="btn sm ghost" onClick={() => setEdit({ ...edit, question_ids: [] })}>Limpar</button></div>
            <div style={{ maxHeight: 300, overflowY: 'auto', border: '1px solid var(--line)', borderRadius: 10, padding: '4px 12px' }}>
              {questions.filter((q) => q.active).map((q) => {
                const on = edit.question_ids.includes(q.id)
                return (
                  <label key={q.id} className="list-row" style={{ alignItems: 'flex-start', cursor: 'pointer' }}>
                    <input type="checkbox" checked={on} onChange={() => setEdit({ ...edit, question_ids: on ? edit.question_ids.filter((x) => x !== q.id) : [...edit.question_ids, q.id] })} />
                    <span className="small"><span className={`tag ${q.kind === 'sessao' ? 'red' : 'green'}`}>{q.kind === 'sessao' ? 'Sessão' : 'Estudo'}</span> {q.prompt}{on && <b> · #{edit.question_ids.indexOf(q.id) + 1}</b>}</span>
                  </label>
                )
              })}
            </div>
            <p className="small muted">A ordem das perguntas segue a ordem em que as marca. Perguntas de estudo usadas numa sessão deixam de aparecer no estudo enquanto a sessão estiver aberta.</p>
            <button className="btn"><Save size={18} />Guardar</button>
          </form>
        )}
      </Modal>
    </div>
  )
}
