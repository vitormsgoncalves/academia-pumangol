import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { LogOut, Fuel, Map, UserRound } from 'lucide-react'
import { Modal, initials } from '../components/ui'
import { rpc } from '../lib/supabase'
import { store, ROLES } from '../lib/store'

export function Topbar({ course, participant, onLogout }) {
  return (
    <header className="topbar">
      <div className="wrap">
        <Link to={course ? `/f/${course.id}` : '/'} aria-label="Início"><img className="logo" src="./brand/academia.png" alt="Academia Pumangol" /></Link>
        <div className="spacer" />
        {participant && (
          <div className="who">
            <span className="avatar">{initials(participant.name)}</span>
            <span className="small" style={{ lineHeight: 1.2 }}><strong>{participant.name}</strong><br /><span className="muted">{participant.role} · {participant.posto}</span></span>
            <button className="btn icon ghost" onClick={onLogout} title="Sair" aria-label="Sair"><LogOut size={16} /></button>
          </div>
        )}
      </div>
    </header>
  )
}

export function IdentifyModal({ open, course, onDone }) {
  const [name, setName] = useState('')
  const [role, setRole] = useState('')
  const [posto, setPosto] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const icons = { 'Gestor de Posto': Fuel, RTM: Map, 'Outra função': UserRound }
  async function submit(e) {
    e.preventDefault()
    if (name.trim().length < 2 || !role || posto.trim().length < 2) { setErr('Preencha nome, função e posto.'); return }
    setBusy(true); setErr('')
    try {
      const id = await rpc('ap_register', { p_code: store.code, p_name: name, p_role: role, p_posto: posto })
      const p = { id, name: name.trim(), role, posto: posto.trim() }
      store.setParticipant(course.id, p)
      onDone(p)
    } catch (e2) { setErr(e2.message) } finally { setBusy(false) }
  }
  return (
    <Modal open={open} label="Identificação">
      <form className="stack" onSubmit={submit}>
        <div>
          <h2>Identifique-se</h2>
          <p className="muted small" style={{ marginTop: 6 }}>O seu nome aparece nos resultados das sessões de perguntas desta formação.</p>
        </div>
        <div className="field"><label htmlFor="nm">Nome</label><input id="nm" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></div>
        <div className="field">
          <label>Função</label>
          <div className="segmented" role="group" aria-label="Função">
            {ROLES.map((r) => { const I = icons[r]; return (
              <motion.button type="button" key={r} aria-pressed={role === r} onClick={() => setRole(r)} whileTap={{ scale: .95 }}><I size={20} />{r}</motion.button>
            ) })}
          </div>
        </div>
        <div className="field"><label htmlFor="ps">{role === 'RTM' ? 'Território / postos' : 'Posto'}</label><input id="ps" className="input" value={posto} onChange={(e) => setPosto(e.target.value)} placeholder="Ex.: PA Talatona" /></div>
        {err && <p role="alert" style={{ color: 'var(--pg-red)', fontWeight: 600 }}>{err}</p>}
        <button className="btn" disabled={busy}>{busy ? 'A guardar…' : 'Continuar'}</button>
      </form>
    </Modal>
  )
}

export function useLogout(course) {
  const nav = useNavigate()
  return () => { if (course) store.clearParticipant(course.id); store.clearCode(); nav('/') }
}
