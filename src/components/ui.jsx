import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, animate, useInView } from 'framer-motion'
import { Award, BookOpen, Building2, Calculator, Calendar, ChartColumn, Check, Circle, Clipboard, Clock, CreditCard, Eye, FileText, Filter, Flag, FolderOpen, Fuel, Gauge, GraduationCap, Handshake, Hash, Info, Layers, Lightbulb, Lock, Map, Package, Pencil, Presentation, Radio, Rocket, Ruler, Scale, Search, Shield, Sparkles, Split, Target, TrendingDown, TrendingUp, TriangleAlert, Trophy, Users, Wallet, Zap } from 'lucide-react'

const ICONS = {
  flag: Flag, target: Target, users: Users, calendar: Calendar, presentation: Presentation, handshake: Handshake,
  clipboard: Clipboard, calculator: Calculator, map: Map, split: Split, file: FileText, rocket: Rocket,
  'trending-down': TrendingDown, 'trending-up': TrendingUp, lightbulb: Lightbulb, layers: Layers, fuel: Fuel,
  filter: Filter, building: Building2, hash: Hash, wallet: Wallet, package: Package, clock: Clock,
  'credit-card': CreditCard, alert: TriangleAlert, zap: Zap, lock: Lock, 'bar-chart': ChartColumn,
  shield: Shield, search: Search, ruler: Ruler, check: Check, eye: Eye, scale: Scale, pencil: Pencil,
  book: BookOpen, folder: FolderOpen, radio: Radio, sparkles: Sparkles, trophy: Trophy, award: Award,
  gauge: Gauge, info: Info, graduation: GraduationCap,
}
export function Icon({ name, size = 20, ...rest }) {
  const C = ICONS[name] || Circle
  return <C size={size} strokeWidth={2} aria-hidden="true" {...rest} />
}

// Ícone animado: entra com mola e "respira" ao passar o rato
export function MotionIcon({ name, size = 22, delay = 0 }) {
  return (
    <motion.span className="icon-chip"
      initial={{ scale: 0.4, rotate: -25, opacity: 0 }}
      whileInView={{ scale: 1, rotate: 0, opacity: 1 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ type: 'spring', stiffness: 260, damping: 16, delay }}
      whileHover={{ rotate: [0, -10, 10, -4, 0], transition: { duration: 0.5 } }}>
      <Icon name={name} size={size} />
    </motion.span>
  )
}

// Arcos da Academia (motivo da marca), desenhados em movimento
export function Arches({ className = 'arches', animateIn = true }) {
  const arcs = [
    { d: 'M40 400 C 60 170, 230 170, 250 400', w: 46, c: '#70a64c', o: 0.95 },
    { d: 'M200 400 C 240 40, 470 30, 520 400', w: 58, c: '#ffffff', o: 0.9 },
    { d: 'M420 400 C 470 120, 690 110, 740 400', w: 46, c: '#70a64c', o: 0.75 },
  ]
  return (
    <svg className={className} viewBox="0 0 780 420" aria-hidden="true">
      {arcs.map((a, i) => (
        <motion.path key={i} d={a.d} fill="none" stroke={a.c} strokeWidth={a.w} strokeLinecap="butt" opacity={a.o}
          initial={animateIn ? { pathLength: 0 } : false} animate={{ pathLength: 1 }}
          transition={{ duration: 1.6, delay: 0.2 + i * 0.25, ease: [0.22, 1, 0.36, 1] }} />
      ))}
    </svg>
  )
}

// Temporizador em arco (esvazia como um depósito)
export function ArchTimer({ remaining, total, light = true }) {
  const frac = total > 0 ? Math.max(0, Math.min(1, remaining / total)) : 0
  const color = frac < 0.25 ? '#d60324' : '#70a64c'
  return (
    <div className="arch-timer" role="timer" aria-label={`${Math.ceil(remaining)} segundos`}>
      <svg viewBox="0 0 100 56" width="84" height="52">
        <path d="M8 52 A 42 42 0 0 1 92 52" fill="none" stroke={light ? 'rgba(255,255,255,.18)' : '#cfdddb'} strokeWidth="9" strokeLinecap="round" />
        <path d="M8 52 A 42 42 0 0 1 92 52" fill="none" stroke={color} strokeWidth="9" strokeLinecap="round"
          pathLength="1" strokeDasharray="1" strokeDashoffset={1 - frac} style={{ transition: 'stroke-dashoffset .25s linear, stroke .3s' }} />
      </svg>
      <div className="t" style={{ color: light ? '#fff' : 'var(--petrol)' }}>{Math.max(0, Math.ceil(remaining))}</div>
    </div>
  )
}

// Número que conta até ao valor (aceita "1,88 M Kz", "+5,5%", "−53%")
export function CountUp({ text }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true })
  const m = String(text).match(/^([^\d−-]*)([−-]?)([\d\s.]*\d(?:,\d+)?)(.*)$/)
  const [shown, setShown] = useState(m ? null : text)
  useEffect(() => {
    if (!m || !inView) return
    const [, pre, sign, num, post] = m
    const dec = num.includes(',') ? num.split(',')[1].length : 0
    const target = parseFloat(num.replace(/\s/g, '').replace(',', '.'))
    const ctrl = animate(0, target, {
      duration: 1.1, ease: 'easeOut',
      onUpdate: (v) => setShown(pre + sign + v.toLocaleString('pt-PT', { minimumFractionDigits: dec, maximumFractionDigits: dec }).replace(/ /g, ' ') + post),
    })
    return () => ctrl.stop()
  }, [inView]) // eslint-disable-line
  return <span ref={ref}>{shown ?? text.replace(/[\d]/g, '0')}</span>
}

export function Reveal({ children, delay = 0, y = 18, className, as = 'div' }) {
  const C = motion[as]
  return (
    <C className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </C>
  )
}

export function Modal({ open, onClose, children, label }) {
  useEffect(() => {
    if (!open) return
    const k = (e) => e.key === 'Escape' && onClose?.()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open, onClose])
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="modal-back" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div className="modal" role="dialog" aria-modal="true" aria-label={label}
            initial={{ y: 40, scale: 0.96, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: 30, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 26 }} onClick={(e) => e.stopPropagation()}>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

let toastSet = null
export function toast(msg) { toastSet?.(msg) }
export function ToastHost() {
  const [msg, setMsg] = useState(null)
  useEffect(() => { toastSet = setMsg; return () => { toastSet = null } }, [])
  useEffect(() => { if (msg) { const t = setTimeout(() => setMsg(null), 2600); return () => clearTimeout(t) } }, [msg])
  return (
    <AnimatePresence>
      {msg && <motion.div className="toast" role="status" initial={{ y: 30, opacity: 0, x: '-50%' }} animate={{ y: 0, opacity: 1, x: '-50%' }} exit={{ y: 20, opacity: 0, x: '-50%' }}>{msg}</motion.div>}
    </AnimatePresence>
  )
}

export function Spinner({ label = 'A carregar' }) {
  return (
    <div className="empty" role="status">
      <motion.svg width="56" height="34" viewBox="0 0 100 56" aria-hidden="true">
        <motion.path d="M8 52 A 42 42 0 0 1 92 52" fill="none" stroke="#70a64c" strokeWidth="9" strokeLinecap="round"
          animate={{ pathLength: [0.1, 1, 0.1], pathOffset: [0, 0, 0.9] }} transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }} />
      </motion.svg>
      <span>{label}…</span>
    </div>
  )
}

export const initials = (n = '') => n.trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase()
export const fmtKz = (v, dec = 2) => (v / 1e6).toLocaleString('pt-PT', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + ' M Kz'
export const fmtN = (v, dec = 0) => Number(v).toLocaleString('pt-PT', { minimumFractionDigits: dec, maximumFractionDigits: dec }).replace(/ /g, ' ')
