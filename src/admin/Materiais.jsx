import { useEffect, useState } from 'react'
import { Plus, Save, Trash2, Upload } from 'lucide-react'
import { supabase, fileUrl, BUCKET } from '../lib/supabase'
import { toast, Modal } from '../components/ui'
import { Header, NoCourse, uploadFile, useDays } from './common'

const CATS = ['Anexos', 'Entregáveis', 'Material de estudo', 'Leituras', 'Vídeos', 'Outros']

export default function Materiais({ course }) {
  const [days] = useDays(course?.id)
  const [rows, setRows] = useState([])
  const [edit, setEdit] = useState(null)
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = async () => {
    if (!course) return
    const { data } = await supabase.from('ap_materials').select('*').eq('course_id', course.id).order('sort').order('created_at')
    setRows(data || [])
  }
  useEffect(() => { load() }, [course?.id]) // eslint-disable-line
  if (!course) return <NoCourse />

  async function save(e) {
    e.preventDefault(); setBusy(true)
    try {
      let { id, created_at, ...f } = edit // eslint-disable-line
      f = { ...f, course_id: course.id, day_id: f.day_id || null, sort: Number(f.sort) || 0 }
      if (file) {
        f.file_path = await uploadFile(file, `courses/${course.id}/materials`)
        f.file_type = file.name.split('.').pop().toLowerCase()
        f.url = null
      } else if (f.url) { f.file_type = f.file_type || 'link' }
      if (!f.file_path && !f.url) throw new Error('Escolha um ficheiro ou indique um link')
      const { error } = id ? await supabase.from('ap_materials').update(f).eq('id', id) : await supabase.from('ap_materials').insert(f)
      if (error) throw error
      toast('Documento guardado'); setEdit(null); setFile(null); load()
    } catch (er) { toast(er.message) } finally { setBusy(false) }
  }
  async function remove(m) {
    if (!confirm(`Apagar “${m.title}” de forma definitiva?`)) return
    if (m.file_path && !m.file_path.startsWith('templates/')) await supabase.storage.from(BUCKET).remove([m.file_path])
    await supabase.from('ap_materials').delete().eq('id', m.id); load()
  }
  const dayName = (id) => days.find((d) => d.id === id)?.number

  return (
    <div className="stack" style={{ gap: 16 }}>
      <Header title="Repositório" sub="Anexos, entregáveis e material de estudo. Ficam disponíveis no dia escolhido e no repositório geral.">
        <button className="btn" onClick={() => { setFile(null); setEdit({ title: '', description: '', category: 'Anexos', day_id: '', url: '', sort: 0 }) }}><Plus size={18} />Adicionar documento</button>
      </Header>
      <div className="panel">
        {rows.map((m) => (
          <div className="list-row" key={m.id}>
            <span className="tag">{(m.file_type || 'link').toUpperCase()}</span>
            <div style={{ flex: 1 }}>
              <a href={fileUrl(m.file_path || m.url)} target="_blank" rel="noreferrer"><strong>{m.title}</strong></a>
              <div className="small muted">{m.category}{m.day_id ? ` · Dia ${dayName(m.day_id)}` : ' · Toda a formação'}{m.description ? ` · ${m.description}` : ''}</div>
            </div>
            <button className="btn sm ghost" onClick={() => { setFile(null); setEdit({ ...m, day_id: m.day_id || '' }) }}>Editar</button>
            <button className="btn sm ghost" onClick={() => remove(m)} aria-label="Apagar"><Trash2 size={15} /></button>
          </div>
        ))}
        {!rows.length && <p className="muted">O repositório está vazio.</p>}
      </div>
      <Modal open={!!edit} onClose={() => setEdit(null)} label="Documento">
        {edit && (
          <form className="stack" onSubmit={save}>
            <h2>{edit.id ? 'Editar documento' : 'Novo documento'}</h2>
            <div className="field"><label>Título</label><input className="input" required value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></div>
            <div className="field"><label>Descrição</label><textarea className="textarea" value={edit.description || ''} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></div>
            <div className="grid2">
              <div className="field"><label>Categoria</label><select className="select" value={edit.category} onChange={(e) => setEdit({ ...edit, category: e.target.value })}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></div>
              <div className="field"><label>Dia</label><select className="select" value={edit.day_id} onChange={(e) => setEdit({ ...edit, day_id: e.target.value })}><option value="">Toda a formação</option>{days.map((d) => <option key={d.id} value={d.id}>Dia {d.number}</option>)}</select></div>
            </div>
            <label className="btn ghost"><Upload size={18} />{file ? file.name : edit.file_path ? 'Substituir ficheiro' : 'Escolher ficheiro'}<input type="file" hidden onChange={(e) => setFile(e.target.files?.[0] || null)} /></label>
            <div className="field"><label>…ou link externo</label><input className="input" type="url" placeholder="https://" value={edit.url || ''} onChange={(e) => setEdit({ ...edit, url: e.target.value })} disabled={!!file} /></div>
            <button className="btn" disabled={busy}><Save size={18} />{busy ? 'A carregar…' : 'Guardar'}</button>
          </form>
        )}
      </Modal>
    </div>
  )
}
