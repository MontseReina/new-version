import { useCierreCubo } from '../modules/sama/useCuboAuto'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { addDays, todayStr } from '../lib/dates'
import { useEventos } from '../modules/calendario/store'
import { atrasado, porHacer, usePendientes } from '../modules/pendientes/store'
import { BARRA } from '../secciones'
import { DEMO } from '../store/repo'
import { Icono } from './Icono'

export function Layout() {
  useCierreCubo()
  const { lista } = usePendientes()
  const hoy = todayStr()
  const pend = porHacer(lista ?? [])
  const { lista: eventos } = useEventos()
  // Eventos de hoy y de mañana.
  const cerca = (eventos ?? []).filter((e) => e.dia >= hoy && e.dia <= addDays(hoy, 1)).length
  const alerta = pend.some((p) => p.prioridad === 'urgente' || atrasado(p, hoy))
  return (
    <div className="app">
      <header className="topbar">
        <Link to="/" className="title" style={{ color: 'inherit', textDecoration: 'none' }}>New Version</Link>
        {DEMO && <span className="badge demo">Demo</span>}
        <Link to="/estado" className={'badge ' + (alerta ? 'alert' : pend.length ? 'warn' : '')} title="Pendientes" aria-label={`Pendientes: ${pend.length}`}><Icono n="pendientes" /> {pend.length}</Link>
        <Link to="/estado" state={{ calendario: true }} className={'badge ' + (cerca ? 'warn' : '')} title="Calendario: hoy y mañana" aria-label={`Eventos de hoy y de mañana: ${cerca}`}><Icono n="calendario" /> {cerca}</Link>
      </header>
      {/* Barra de la 0.51.0: seis destinos, los mismos en el móvil (abajo) y en pantallas anchas (arriba). El resto, en Pilares. */}
      <nav className="tabbar" aria-label="Secciones">
        {BARRA.map((b) => (
          <NavLink key={b.id} to={b.to} end={b.to === '/'} className={({ isActive }) => (isActive ? 'active' : '')}>
            <span className="ico"><Icono n={b.id} /></span>
            <span className="tab-largo">{b.name}</span><span className="tab-corto">{b.corto ?? b.name}</span>
          </NavLink>
        ))}
      </nav>
      <main className="content"><Outlet /></main>
    </div>
  )
}
