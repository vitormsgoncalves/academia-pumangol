import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Download, Maximize2, FileText } from 'lucide-react'
import { Spinner } from '../components/ui'

let pdfjsP = null
function loadPdfjs() {
  if (!pdfjsP) {
    pdfjsP = Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]).then(([lib, w]) => {
      lib.GlobalWorkerOptions.workerSrc = w.default
      return lib
    })
  }
  return pdfjsP
}

export default function PdfViewer({ url, fileName = 'slides.pdf' }) {
  const [doc, setDoc] = useState(null)
  const [page, setPage] = useState(1)
  const [err, setErr] = useState('')
  const canvas = useRef(null)
  const box = useRef(null)
  const task = useRef(null)

  useEffect(() => {
    if (!url) return
    let alive = true
    setDoc(null); setErr(''); setPage(1)
    loadPdfjs().then((lib) => lib.getDocument(url).promise).then((d) => alive && setDoc(d)).catch(() => alive && setErr('Não foi possível abrir o PDF.'))
    return () => { alive = false }
  }, [url])

  useEffect(() => {
    if (!doc || !canvas.current) return
    let cancelled = false
    doc.getPage(page).then((p) => {
      if (cancelled) return
      const w = box.current?.clientWidth || 900
      const vp0 = p.getViewport({ scale: 1 })
      const scale = (w / vp0.width) * Math.min(window.devicePixelRatio || 1, 2)
      const vp = p.getViewport({ scale })
      const c = canvas.current
      c.width = vp.width; c.height = vp.height
      task.current?.cancel?.()
      task.current = p.render({ canvasContext: c.getContext('2d'), viewport: vp, canvas: c })
      task.current.promise.catch(() => {})
    })
    return () => { cancelled = true }
  }, [doc, page])

  useEffect(() => {
    const k = (e) => {
      if (!doc || ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return
      if (e.key === 'ArrowRight') setPage((p) => Math.min(doc.numPages, p + 1))
      if (e.key === 'ArrowLeft') setPage((p) => Math.max(1, p - 1))
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [doc])

  if (!url) return <div className="empty"><FileText size={36} /><p>Os slides deste dia ainda não foram carregados.</p></div>
  if (err) return <div className="empty">{err}</div>

  // gesto de deslizar no telemóvel
  let sx = 0
  return (
    <div className="stack">
      <div className="row">
        <a className="btn leaf" href={url} download={fileName} target="_blank" rel="noreferrer"><Download size={18} /> Descarregar PDF</a>
        <span className="muted small">Use as setas do teclado ou deslize para mudar de slide.</span>
      </div>
      <div className="viewer" ref={box}>
        {!doc ? <Spinner label="A abrir os slides" /> : (
          <>
            <div style={{ position: 'relative', overflow: 'hidden' }}
              onTouchStart={(e) => { sx = e.touches[0].clientX }}
              onTouchEnd={(e) => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) setPage((p) => Math.max(1, Math.min(doc.numPages, p + (dx < 0 ? 1 : -1)))) }}>
              <motion.canvas key={page} ref={canvas} aria-label={`Slide ${page} de ${doc.numPages}`}
                initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: .25 }} />
            </div>
            <div className="bar">
              <button className="btn icon leaf" onClick={() => setPage(Math.max(1, page - 1))} disabled={page === 1} aria-label="Slide anterior"><ChevronLeft size={18} /></button>
              <strong>{page} / {doc.numPages}</strong>
              <button className="btn icon leaf" onClick={() => setPage(Math.min(doc.numPages, page + 1))} disabled={page === doc.numPages} aria-label="Slide seguinte"><ChevronRight size={18} /></button>
              <input type="range" min={1} max={doc.numPages} value={page} onChange={(e) => setPage(Number(e.target.value))} style={{ flex: 1, accentColor: '#70a64c' }} aria-label="Ir para slide" />
              <button className="btn icon ghost" style={{ color: '#fff' }} onClick={() => box.current?.requestFullscreen?.()} aria-label="Ecrã inteiro"><Maximize2 size={16} /></button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
