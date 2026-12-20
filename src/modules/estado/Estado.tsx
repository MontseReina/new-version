import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { todayStr } from '../../lib/dates'
import { useSettings } from '../../store/useSettings'
import Calendario from '../calendario/Calendario'
import { ListaPendientes } from '../pendientes/Pendientes'
import { Cabecera } from './Cabecera'
import { Fichas, PorIniciar } from './Fichas'
import { GRUPO_INICIAR, nuevoId, type Duda, type EstadoCfg } from './logica'

export type Pestana = 'pendiente' | 'diagnosticos' | 'hago'
const PESTANAS: [Pestana, string, string][] = [['pendiente', 'Pendiente', '/estado'], ['diagnosticos', 'Diagnósticos', '/estado/diagnosticos'], ['hago', 'Qué hago', '/estado/hago']]

/** Mi estado: lo pendiente y el calendario (antes en Inicio), los diagnósticos y lo que está haciendo. */
export default function Estado({ ver = 'pendiente' }: { ver?: Pestana }) {
  const [cfg] = useSettings<EstadoCfg>('estado')
  const loc = useLocation()
  const cal = useRef<HTMLDivElement>(null)
  // Desde el 📅 de arriba (o al volver de Google) se baja hasta el calendario.
  const alCalendario = (loc.state as { calendario?: boolean } | null)?.calendario || loc.search.includes('google=')
  useEffect(() => {
    if (ver !== 'pendiente' || !alCalendario || !cfg) return
    const t = window.setTimeout(() => cal.current?.scrollIntoView({ block: 'start' }), 250)
    return () => window.clearTimeout(t)
  }, [loc.key, ver, alCalendario, !cfg])
  return (
    <div>
      <h1>Mi estado</h1>
      <nav className="hojas est-pestanas" aria-label="Apartados de Mi estado">
        {PESTANAS.map(([k, t, to]) => <Link key={k} to={to} className={'hoja' + (k === ver ? ' on' : '')} aria-current={k === ver ? 'page' : undefined}>{t}</Link>)}
      </nav>
      {!cfg ? <p className="muted">Cargando…</p> : ver === 'diagnosticos' ? <Fichas key="dx" l="diagnosticos" cfg={cfg} /> : ver === 'hago' ? <Fichas key="hago" l="pautas" cfg={cfg} /> : (
        <>
          <Cabecera revision={cfg.revision} />
          <ListaPendientes orden={cfg.grupos_pendientes} extra={{ grupo: GRUPO_INICIAR, contenido: <PorIniciar cfg={cfg} /> }} />
          <div ref={cal} className="est-cal"><Calendario dentro /></div>
          <Dudas lista={cfg.dudas ?? []} />
        </>
      )}
    </div>
  )
}

/** Preguntas abiertas hasta que las cierra. */
function Dudas({ lista }: { lista: Duda[] }) {
  const [, save] = useSettings<EstadoCfg>('estado')
  const [nueva, setNueva] = useState('')
  const [verCerradas, setVerCerradas] = useState(false)
  const [fallo, setFallo] = useState('')
  const guardar = (dudas: Duda[]) => { setFallo(''); return save({ dudas }).catch((e: Error) => setFallo(e.message)) }
  const abiertas = lista.filter((d) => !d.cerrada), cerradas = lista.filter((d) => d.cerrada)
  const Fila = ({ d }: { d: Duda }) => (
    <label className={'check est-duda' + (d.cerrada ? ' done' : '')}>
      <input type="checkbox" checked={!!d.cerrada} onChange={() => void guardar(lista.map((x) => (x.id === d.id ? { ...x, cerrada: d.cerrada ? null : todayStr() } : x)))} />
      <span><strong>{d.texto}</strong>{d.nota && <><br /><span className="muted small">{d.nota}</span></>}</span>
    </label>
  )
  return (
    <section className="card">
      <h2 style={{ marginTop: 0 }}>Por confirmar</h2>
      <p className="muted small">Dudas abiertas hasta que las cierres.</p>
      {abiertas.map((d) => <Fila key={d.id} d={d} />)}
      {!abiertas.length && <p className="muted small">No hay dudas abiertas.</p>}
      <form className="row" style={{ flexWrap: 'nowrap', marginTop: '.6rem' }} onSubmit={(e) => { e.preventDefault(); const t = nueva.trim(); if (t) void guardar([...lista, { id: nuevoId(), texto: t }]).then(() => setNueva('')) }}>
        <input type="text" aria-label="Nueva duda" placeholder="Añadir una duda" value={nueva} onChange={(e) => setNueva(e.target.value)} />
        <button className="btn sm" disabled={!nueva.trim()}>Añadir</button>
      </form>
      {fallo && <p className="error">No se ha podido guardar: {fallo}</p>}
      {cerradas.length > 0 && <button type="button" className="btn sm ghost" style={{ marginTop: '.6rem' }} onClick={() => setVerCerradas(!verCerradas)}>{verCerradas ? 'Ocultar cerradas' : `Ver cerradas (${cerradas.length})`}</button>}
      {verCerradas && cerradas.map((d) => <Fila key={d.id} d={d} />)}
    </section>
  )
}
