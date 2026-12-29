import { Link } from 'react-router-dom'
import { fmtDate, todayStr } from '../lib/dates'
import { RegistroHoy } from '../modules/registro/Hoy'
import { Icono } from '../components/Icono'

/** Inicio con la línea nueva (0.58.0): anillo de lo anotado hoy, un círculo por apartado, lo siguiente, dos cifras y el acceso a Mi estado.
 *  Los pilares se abren desde su destino de la barra. */
export function Inicio() {
  const hoy = todayStr()
  return (
    <div className="nl">
      <div><p className="nl-sub nl-fecha">{fmtDate(hoy)}</p><h1>Tu día</h1></div>
      <RegistroHoy />
      <Link to="/estado" className="nl-acceso"><span><strong>Mi estado</strong> · pendientes y calendario</span><Icono n="siguiente" /></Link>
    </div>
  )
}
