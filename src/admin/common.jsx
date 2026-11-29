import { useEffect, useState } from 'react'
import { supabase, BUCKET } from '../lib/supabase'

export function useDays(courseId) {
  const [days, setDays] = useState([])
  const load = async () => {
    if (!courseId) return setDays([])
    const { data } = await supabase.from('ap_days').select('id, number, title, published, pdf_path').eq('course_id', courseId).order('number')
    setDays(data || [])
  }
  useEffect(() => { load() }, [courseId]) // eslint-disable-line
  return [days, load]
}

export function DaySelect({ days, value, onChange }) {
  return (
    <select className="select" value={value || ''} onChange={(e) => onChange(e.target.value)} aria-label="Dia">
      {days.map((d) => <option key={d.id} value={d.id}>Dia {d.number}: {d.title}</option>)}
    </select>
  )
}

export async function uploadFile(file, prefix) {
  const clean = file.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.-]+/g, '_')
  const path = `${prefix}/${crypto.randomUUID().slice(0, 8)}-${clean}`
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { upsert: false, contentType: file.type || undefined })
  if (error) throw error
  return path
}

export function NoCourse() {
  return <div className="empty">Crie primeiro uma formação no separador Formações.</div>
}

export function Header({ title, sub, children }) {
  return (
    <div className="row" style={{ marginBottom: 20, alignItems: 'flex-end' }}>
      <div style={{ flex: 1 }}><h1>{title}</h1>{sub && <p className="muted">{sub}</p>}</div>
      {children}
    </div>
  )
}

export function downloadCsv(name, rows) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const csv = '﻿' + rows.map((r) => r.map(esc).join(';')).join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  a.download = name; a.click()
}
