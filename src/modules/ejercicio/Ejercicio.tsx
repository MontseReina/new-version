import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { DateNav } from '../../components/DateNav'
import { nowHM, todayStr } from '../../lib/dates'
import { useDaily } from '../../store/useDaily'

/** Una actividad del día: la hora y lo que hice, con mis palabras. */
export type Actividad = { hora?: string | null; que?: string | null }
export type EjercicioDia = { actividades?: Actividad[] }

/**
 * Ejercicio (desde la 0.33.0), de momento solo para anotar: cada actividad con su hora y lo que hice.
 * Así se puede cruzar después con los episodios de Disautonomía de ese día.
 */
export default function Ejercicio() {
  const date = useParams().date ?? todayStr()
  const { value: d, set, state, retry } = useDaily<EjercicioDia>('ejercicio', date)
  const lista = d.actividades ?? []
  const [quitando, setQuitando] = useState<number | null>(null)
  const poner = (i: number, patch: Actividad) => set((a) => ({ actividades: (a.actividades ?? []).map((x, k) => (k === i ? { ...x, ...patch } : x)) }))
  const nueva = () => set((a) => ({ actividades: [...(a.actividades ?? []), { hora: date === todayStr() ? nowHM() : null, que: null }] }))
  const estado = state === 'cargando' ? 'Cargando…' : state === 'guardando' ? 'Guardando…' : state === 'error' ? 'Sin guardar' : 'Guardado'

  return (
    <div>
      <h1>Ejercicio</h1>
      <DateNav date={date} base="/ejercicio" sub={estado} />
      {state === 'error' && (
        <div className="notice small">No se ha podido guardar. Revisa la conexión. <button type="button" className="btn sm secondary" onClick={() => void retry()}>Reintentar</button></div>
      )}
      <fieldset className="sint" disabled={state === 'cargando'}>
        <div className="card sint-grupo">
          <h3>🏃 Actividad realizada</h3>
          {lista.length === 0 && <p className="muted small" style={{ marginTop: 0 }}>Hoy sin actividad anotada.</p>}
          {lista.map((x, i) => (
            <div className="depo" key={i}>
              <div className="row between">
                <label className="row small" style={{ gap: '.4rem' }}>
                  <span className="muted">🕐 Hora</span>
                  <input type="time" aria-label={`Hora de la actividad ${i + 1}`} style={{ width: '7.5rem' }} value={x.hora ?? ''} onChange={(e) => poner(i, { hora: e.target.value || null })} />
                </label>
                {quitando === i ? (
                  <span className="row small" style={{ gap: '.5rem' }}>
                    <span>¿Quitar?</span>
                    <button type="button" className="linkbtn" onClick={() => { set((a) => ({ actividades: (a.actividades ?? []).filter((_, k) => k !== i) })); setQuitando(null) }}>Sí, quitar</button>
                    <button type="button" className="linkbtn" onClick={() => setQuitando(null)}>No</button>
                  </span>
                ) : <button type="button" className="linkbtn" onClick={() => setQuitando(i)}>Quitar</button>}
              </div>
              <textarea rows={3} aria-label={`Qué hice en la actividad ${i + 1}`} placeholder="Qué hice: caminar 20 min, estiramientos, subir escaleras, tareas de casa… y cómo me sentí" style={{ width: '100%', marginTop: '.4rem' }}
                value={x.que ?? ''} onChange={(e) => poner(i, { que: e.target.value || null })} />
            </div>
          ))}
          <div className="row" style={{ marginTop: '.5rem' }}>
            <button type="button" className="btn sm secondary" onClick={nueva}>+ Añadir actividad</button>
          </div>
        </div>
      </fieldset>
      <p className="muted small">Lo anotado aquí servirá para ver qué actividad coincide con más episodios de disautonomía.</p>
    </div>
  )
}
