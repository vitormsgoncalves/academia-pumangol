import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, KeyRound } from 'lucide-react'
import { Arches } from '../components/ui'
import { rpc } from '../lib/supabase'
import { store } from '../lib/store'

export default function Entrada() {
  const nav = useNavigate()
  const [code, setCode] = useState(new URLSearchParams(location.hash.split('?')[1] || '').get('c') || '')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  // link/QR com ?c=CÓDIGO: entra automaticamente
  useEffect(() => { if (code.trim()) go() }, []) // eslint-disable-line

  async function go(e) {
    e?.preventDefault()
    if (!code.trim()) return
    setBusy(true); setErr('')
    try {
      const c = await rpc('ap_join', { p_code: code.trim() })
      if (!c) { setErr('Código não reconhecido. Confirme com o formador.'); return }
      store.setCode(code.trim().toUpperCase())
      nav(`/f/${c.id}`)
    } catch { setErr('Sem ligação. Tente de novo.') } finally { setBusy(false) }
  }

  return (
    <main className="gate">
      <Arches />
      <motion.form className="gate-card" onSubmit={go} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .6 }}>
        <motion.img src="./brand/academia.png" alt="Academia Pumangol" style={{ width: 220 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .3 }} />
        <h1>Entre na sua formação</h1>
        <p>Use o código de acesso que o formador partilhou na sala.</p>
        <label className="sr-only" htmlFor="code">Código de acesso</label>
        <motion.input id="code" className="code-input" value={code} onChange={(e) => setCode(e.target.value)} placeholder="CÓDIGO"
          autoComplete="off" autoCapitalize="characters" spellCheck={false}
          animate={err ? { x: [0, -10, 10, -6, 6, 0] } : {}} transition={{ duration: .4 }} />
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn leaf" disabled={busy || !code.trim()} style={{ padding: 16, fontSize: '1.05rem' }}>
          <KeyRound size={18} /> {busy ? 'A verificar…' : 'Entrar'} <ArrowRight size={18} />
        </button>
      </motion.form>
      <div className="gate-foot">© Academia Pumangol · <a href="#/admin">Área de gestão</a></div>
    </main>
  )
}
