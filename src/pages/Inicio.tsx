import { Link } from 'react-router-dom'
import { fmtDate, todayStr } from '../lib/dates'
import { RegistroHoy } from '../modules/registro/Hoy'
import { Icono, hayIcono } from '../components/Icono'
import { seccionesDePilares } from '../secciones'

/** Inicio: avisos, lo que queda por rellenar hoy (como en Huma), el acceso a Mi estado (pendientes y calendario, desde la 0.43.0) y los pilares. Los objetivos de la semana están en Evaluaciones. */
export function Inicio() {
  const hoy = todayStr()
  return (
    <div>
      <h1>Hoy</h1>
      <p className="muted" style={{ textTransform: 'capitalize' }}>{fmtDate(hoy)}</p>

      <RegistroHoy />
      <Link to="/estado" className="card accent est-acceso">
        <span><strong>Mi estado</strong>Pendientes, calendario, diagnósticos y qué hago</span><span aria-hidden="true">›</span>
      </Link>

      <h2>Pilares</h2>
      <div className="grid3">
        {seccionesDePilares().map((p) => <Link key={p.id} className="btn secondary" to={p.to}>{hayIcono(p.id) ? <Icono n={p.id} /> : p.ico} {p.name}</Link>)}
      </div>
    </div>
  )
}
