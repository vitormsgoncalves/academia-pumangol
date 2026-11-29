import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Users, Clock, GraduationCap, ArrowRight, FolderOpen } from 'lucide-react'
import { Arches, Spinner } from '../components/ui'
import { supabase } from '../lib/supabase'
import { Topbar, IdentifyModal, useLogout } from './Shell'
import { useCourse } from './useCourse'

export default function Formacao() {
  const { courseId } = useParams()
  const { course, participant, setParticipant, error, reload } = useCourse(courseId)
  const logout = useLogout(course)

  // actualiza a etiqueta "ao vivo" quando o formador abre uma sessão
  useEffect(() => {
    const ch = supabase.channel('course-live-' + courseId)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ap_live_sessions' }, () => reload())
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [courseId]) // eslint-disable-line

  if (error) return <div className="empty">{error}</div>
  if (!course) return <Spinner />

  return (
    <>
      <Topbar course={course} participant={participant} onLogout={logout} />
      <section className="course-hero">
        <Arches className="arches" />
        <div className="wrap stack" style={{ position: 'relative', zIndex: 2 }}>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="guiding">{course.subtitle}</motion.div>
          <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .1 }} style={{ maxWidth: '22ch' }}>{course.title}</motion.h1>
          {course.description && <p>{course.description}</p>}
          <div className="meta">
            {course.audience && <span><Users size={16} />{course.audience}</span>}
            {course.trainers && <span><GraduationCap size={16} />{course.trainers}</span>}
            <span><Clock size={16} />{course.days.length} dias</span>
          </div>
        </div>
      </section>
      <main className="wrap" style={{ paddingBottom: 64 }}>
        <div className="days">
          {course.days.map((d, i) => {
            const ready = d.has_content
            const Card = (
              <motion.div className={`day-card ${ready ? '' : 'soon'}`} initial={{ opacity: 0, y: 30 }} animate={{ opacity: ready ? 1 : .62, y: 0 }}
                transition={{ delay: .15 + i * .08, type: 'spring', stiffness: 200, damping: 22 }} whileHover={ready ? { y: -6 } : {}}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <span className="num">{d.number}</span>
                  {d.live && <span className="live-pill"><span className="live-dot" />Ao vivo</span>}
                </div>
                <h3>{d.title}</h3>
                {d.guiding_question && <p className="q">{d.guiding_question}</p>}
                <div className="foot">
                  <span>{d.duration}{d.deliverable ? ` · ${d.deliverable}` : ''}</span>
                  {ready ? <ArrowRight size={18} color="var(--petrol)" /> : <span>Em breve</span>}
                </div>
              </motion.div>
            )
            return ready ? <Link key={d.id} to={`/f/${course.id}/dia/${d.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>{Card}</Link> : <div key={d.id}>{Card}</div>
          })}
        </div>
        {course.materials_count > 0 && (
          <Link to={`/f/${course.id}/repositorio`} className="file" style={{ marginTop: 24, maxWidth: 520 }}>
            <span className="icon-chip"><FolderOpen size={22} /></span>
            <span><strong>Repositório da formação</strong><br /><span className="muted small">{course.materials_count} documentos: anexos, entregáveis e material de estudo</span></span>
          </Link>
        )}
      </main>
      <IdentifyModal open={!participant} course={course} onDone={setParticipant} />
    </>
  )
}
