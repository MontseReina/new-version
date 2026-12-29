import { useState, type ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import { DateNav } from './DateNav'
import { nowHM, todayStr } from '../lib/dates'
import { useDaily } from '../store/useDaily'
import { Ico } from './Icono'

/** Una anotación del día: la hora y lo que pasó, con mis palabras. */
export type Anotacion = { hora?: string | null; que?: string | null; guardado?: boolean | null }
export type AnotacionesDia = { actividades?: Anotacion[] }

/**
 * Pantalla de anotaciones libres con hora, una por cosa (desde la 0.33.0). La usan Ejercicio y Emocional:
 * cada una guarda en su propio registro diario (`modulo`), con la lista en `actividades`.
 * Sirve para cruzarlo después con los episodios de Disautonomía de ese día.
 * Desde la 0.37.0 cada anotación se pliega con «Guardar» y se abre con «Desplegar», como los episodios de Disautonomía.
 */
/** Lo que se ve con la anotación plegada: el principio del texto, en una línea. */
const resumen = (t?: string | null) => {
  const s = (t ?? '').replace(/\s+/g, ' ').trim()
  if (!s) return 'Sin texto'
  return s.length > 70 ? s.slice(0, 70).trimEnd() + '…' : s
}

export function Anotaciones({ modulo, titulo, h1, ico, vacio, nombre, placeholder, pie, debajo, encima }: {
  modulo: string; titulo: string; h1: string; ico: ReactNode; vacio: string; nombre: string; placeholder: string; pie: string
  /** Lo que va debajo de las anotaciones (en Ejercicio, lo que llega del reloj y del anillo). */
  debajo?: (date: string) => ReactNode
  /** Lo que va encima de las anotaciones (en Ejercicio, la energía del día). */
  encima?: (date: string) => ReactNode
}) {
  const date = useParams().date ?? todayStr()
  const { value: d, set, state, retry } = useDaily<AnotacionesDia>(modulo, date)
  const lista = d.actividades ?? []
  const [quitando, setQuitando] = useState<number | null>(null)
  const poner = (i: number, patch: Anotacion) => set((a) => ({ actividades: (a.actividades ?? []).map((x, k) => (k === i ? { ...x, ...patch } : x)) }))
  const nueva = () => set((a) => ({ actividades: [...(a.actividades ?? []), { hora: date === todayStr() ? nowHM() : null, que: null }] }))
  const estado = state === 'cargando' ? 'Cargando…' : state === 'guardando' ? 'Guardando…' : state === 'error' ? 'Sin guardar' : 'Guardado'

  return (
    <div>
      <h1>{h1}</h1>
      <DateNav date={date} base={'/' + modulo} sub={estado} />
      {encima?.(date)}
      {state === 'error' && (
        <div className="notice small">No se ha podido guardar. Revisa la conexión. <button type="button" className="btn sm secondary" onClick={() => void retry()}>Reintentar</button></div>
      )}
      <fieldset className="sint" disabled={state === 'cargando'}>
        <div className="card sint-grupo">
          <h3>{ico} {titulo}</h3>
          {lista.length === 0 && <p className="muted small" style={{ marginTop: 0 }}>{vacio}</p>}
          {lista.map((x, i) => x.guardado ? (
            <div className="depo epi-plegado" key={i}>
              <div className="row between">
                <span className="small anot-resumen"><strong><Ico n="hora" /> {x.hora || 'Sin hora'}</strong>{' · '}{resumen(x.que)}</span>
                <button type="button" className="linkbtn" aria-expanded={false} aria-label={`Desplegar ${nombre} ${i + 1}`} onClick={() => poner(i, { guardado: null })}>Desplegar ▾</button>
              </div>
            </div>
          ) : (
            <div className="depo" key={i}>
              <div className="row between">
                <label className="row small" style={{ gap: '.4rem' }}>
                  <span className="muted"><Ico n="hora" /> Hora</span>
                  <input type="time" aria-label={`Hora de ${nombre} ${i + 1}`} style={{ width: '7.5rem' }} value={x.hora ?? ''} onChange={(e) => poner(i, { hora: e.target.value || null })} />
                </label>
                {quitando === i ? (
                  <span className="row small" style={{ gap: '.5rem' }}>
                    <span>¿Quitar?</span>
                    <button type="button" className="linkbtn" onClick={() => { set((a) => ({ actividades: (a.actividades ?? []).filter((_, k) => k !== i) })); setQuitando(null) }}>Sí, quitar</button>
                    <button type="button" className="linkbtn" onClick={() => setQuitando(null)}>No</button>
                  </span>
                ) : <button type="button" className="linkbtn" onClick={() => setQuitando(i)}>Quitar</button>}
              </div>
              <textarea rows={3} aria-label={`Qué pasó en ${nombre} ${i + 1}`} placeholder={placeholder} style={{ width: '100%', marginTop: '.4rem' }}
                value={x.que ?? ''} onChange={(e) => poner(i, { que: e.target.value || null })} />
              <div className="row epi-guardar">
                <button type="button" className="btn sm" aria-label={`Guardar y plegar ${nombre} ${i + 1}`} onClick={() => poner(i, { guardado: true })}>Guardar</button>
              </div>
            </div>
          ))}
          <div className="row" style={{ marginTop: '.5rem' }}>
            <button type="button" className="btn sm secondary" onClick={nueva}>+ Añadir</button>
          </div>
        </div>
      </fieldset>
      {debajo?.(date)}
      <p className="muted small">{pie}</p>
    </div>
  )
}
