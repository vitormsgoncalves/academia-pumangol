import { useState } from 'react'
import { Plus, Save, Trash2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { toast, Modal } from '../components/ui'
import { Header } from './common'

const EMPTY = { title: '', subtitle: '', description: '', audience: '', trainers: '', access_code: '', published: true }

export default function Cursos({ courses, reloadCourses, setCourseId }) {
  const [edit, setEdit] = useState(null)
  const [busy, setBusy] = useState(false)
  const [del, setDel] = useState(null)

  async function save(e) {
    e.preventDefault(); setBusy(true)
    const row = { ...edit, access_code: edit.access_code.trim().toUpperCase() }
    const { id, created_at, sort, ...fields } = row // eslint-disable-line
    const q = id ? supabase.from('ap_courses').update(fields).eq('id', id).select().single() : supabase.from('ap_courses').insert(fields).select().single()
    const { data, error } = await q
    setBusy(false)
    if (error) { toast(error.message.includes('duplicate') ? 'Esse código já está a ser usado' : error.message); return }
    if (!id) {
      // cria automaticamente o Dia 1 vazio
      await supabase.from('ap_days').insert({ course_id: data.id, number: 1, title: 'Dia 1' })
      setCourseId(data.id)
    }
    toast('Formação guardada'); setEdit(null); reloadCourses()
  }
  async function remove() {
    const { error } = await supabase.from('ap_courses').delete().eq('id', del.id)
    if (error) toast(error.message); else { toast('Formação apagada'); reloadCourses() }
    setDel(null)
  }
  const f = (k) => ({ value: edit?.[k] ?? '', onChange: (e) => setEdit({ ...edit, [k]: e.target.value }) })

  return (
    <div>
      <Header title="Formações" sub="Cada formação tem o seu código de acesso, dias, perguntas e repositório.">
        <button className="btn" onClick={() => setEdit({ ...EMPTY, access_code: Math.random().toString(36).slice(2, 8).toUpperCase() })}><Plus size={18} />Nova formação</button>
      </Header>
      <div className="panel">
        {courses.map((c) => (
          <div className="list-row" key={c.id}>
            <div style={{ flex: 1 }}>
              <strong>{c.title}</strong>
              <div className="small muted">{c.subtitle} · Código <b>{c.access_code}</b> {c.published ? <span className="tag green">Publicada</span> : <span className="tag">Oculta</span>}</div>
            </div>
            <button className="btn sm ghost" onClick={() => setEdit(c)}>Editar</button>
            <button className="btn sm ghost" onClick={() => setDel(c)} aria-label="Apagar"><Trash2 size={15} /></button>
          </div>
        ))}
        {!courses.length && <p className="muted">Ainda não há formações.</p>}
      </div>

      <Modal open={!!edit} onClose={() => setEdit(null)} label="Formação">
        {edit && (
          <form className="stack" onSubmit={save}>
            <h2>{edit.id ? 'Editar formação' : 'Nova formação'}</h2>
            <div className="field"><label>Título</label><input className="input" required {...f('title')} /></div>
            <div className="field"><label>Subtítulo</label><input className="input" {...f('subtitle')} /></div>
            <div className="field"><label>Descrição</label><textarea className="textarea" {...f('description')} /></div>
            <div className="field"><label>Público-alvo</label><input className="input" {...f('audience')} /></div>
            <div className="field"><label>Formadores</label><input className="input" {...f('trainers')} /></div>
            <div className="field"><label>Código de acesso</label><input className="input" required minLength={4} {...f('access_code')} style={{ textTransform: 'uppercase', letterSpacing: '.1em' }} /></div>
            <label className="row"><input type="checkbox" checked={!!edit.published} onChange={(e) => setEdit({ ...edit, published: e.target.checked })} /> Publicada (o código funciona)</label>
            <button className="btn" disabled={busy}><Save size={18} />Guardar</button>
          </form>
        )}
      </Modal>
      <Modal open={!!del} onClose={() => setDel(null)} label="Apagar formação">
        {del && <div className="stack">
          <h2>Apagar “{del.title}”?</h2>
          <p>Isto apaga de forma definitiva os dias, perguntas, sessões, participantes e resultados desta formação. Não pode ser desfeito.</p>
          <div className="row"><button className="btn danger" onClick={remove}>Apagar definitivamente</button><button className="btn ghost" onClick={() => setDel(null)}>Cancelar</button></div>
        </div>}
      </Modal>
    </div>
  )
}
