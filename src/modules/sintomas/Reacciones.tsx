import { useState } from 'react'
import { todayStr } from '../../lib/dates'
import { CampoTiempo } from './DatosEpisodio'
import { REACCION_ALARMA, REACCION_APARATOS, REACCION_TRAS, aparatosDe, textoReaccion, type Reaccion, type SintDia } from './logica'
import { Ico } from '../../components/Icono'

const DIEZ = Array.from({ length: 10 }, (_, i) => i + 1)
const ahora = () => new Date().toTimeString().slice(0, 5)

/**
 * Reacciones al comer (desde la 0.33.0): qué comí, cuánto después empezó, qué noté agrupado por aparatos,
 * intensidad, duración y qué hice. Sirve para buscar alimentos que se repiten y para enseñar al médico
 * en cuántos aparatos a la vez aparecen los síntomas.
 */
export function Reacciones({ d, set, date }: { d: SintDia; set: (patch: SintDia | ((actual: SintDia) => SintDia)) => void; date: string }) {
  const lista = d.reacciones ?? []
  const [quitando, setQuitando] = useState<number | null>(null)
  /** Siempre sobre el valor más reciente, para no perder lo escrito justo antes. */
  const poner = (i: number, patch: Reaccion) => set((a) => ({ reacciones: (a.reacciones ?? []).map((x, k) => (k === i ? { ...x, ...patch } : x)) }))
  const nueva = () => set((a) => ({ reacciones: [...(a.reacciones ?? []).map((x) => ({ ...x, guardado: true })), date === todayStr() ? { hora: ahora() } : {}] }))
  const tocar = (i: number, x: Reaccion, k: string) => {
    const s = x.sintomas ?? []
    poner(i, { sintomas: s.includes(k) ? s.filter((y) => y !== k) : [...s, k] })
  }

  return (
    <div className="card sint-grupo">
      <h3><Ico n="plato" /> Reacciones al comer</h3>
      <p className="muted small" style={{ marginTop: 0 }}>Una ficha por reacción: qué comiste, cuánto después empezó y qué notaste. Así se ven los alimentos que se repiten y en cuántos aparatos a la vez aparecen los síntomas.</p>
      {lista.length === 0 && <p className="muted small">Hoy sin reacciones anotadas.</p>}
      {lista.map((x, i) => {
        const quien = `reacción ${i + 1}`
        const aps = aparatosDe(x)
        if (x.guardado) return (
          <div className="depo epi-plegado" key={i}>
            <div className="row between">
              <span className="small"><strong>Reacción {i + 1}</strong>{aps.length > 0 && <> · {aps.map((a) => <Ico key={a.id} n={a.ico} />)}</>} · {textoReaccion(x)}</span>
              <button type="button" className="linkbtn" aria-expanded={false} aria-label={`Desplegar la ${quien}`} onClick={() => poner(i, { guardado: null })}>Desplegar ▾</button>
            </div>
          </div>
        )
        const alarma = (x.sintomas ?? []).some((k) => REACCION_ALARMA.includes(k))
        return (
          <div className="depo" key={i}>
            <div className="row between">
              <strong className="small">Reacción {i + 1}</strong>
              {quitando === i ? (
                <span className="row small" style={{ gap: '.5rem' }}>
                  <span>¿Quitar esta reacción?</span>
                  <button type="button" className="linkbtn" onClick={() => { set((a) => ({ reacciones: (a.reacciones ?? []).filter((_, k) => k !== i) })); setQuitando(null) }}>Sí, quitar</button>
                  <button type="button" className="linkbtn" onClick={() => setQuitando(null)}>No</button>
                </span>
              ) : <button type="button" className="linkbtn" onClick={() => setQuitando(i)}>Quitar</button>}
            </div>
            <label className="field">
              <span><Ico n="plato" /> Qué comí o bebí</span>
              <textarea rows={2} aria-label={`Qué comí en la ${quien}`} placeholder="Alimentos, ingredientes, si era sobras, fermentado, en conserva…" value={x.comida ?? ''} onChange={(e) => poner(i, { comida: e.target.value || null })} />
            </label>
            <div className="row" style={{ marginTop: '.3rem' }}>
              <label className="row small" style={{ gap: '.4rem' }}>
                <span className="muted"><Ico n="hora" /> Empezó a las</span>
                <input type="time" aria-label={`Hora de la ${quien}`} style={{ width: '7.5rem' }} value={x.hora ?? ''} onChange={(e) => poner(i, { hora: e.target.value || null })} />
              </label>
            </div>
            <div className="field">
              <span><Ico n="crono" /> Cuánto después de comer</span>
              <div className="chips" role="group" aria-label={`Cuánto después de comer empezó la ${quien}`}>
                {REACCION_TRAS.map(([k, l]) => <button type="button" key={k} className={'chip ' + (x.tras === k ? 'on' : '')} aria-pressed={x.tras === k} onClick={() => poner(i, { tras: x.tras === k ? null : k })}>{l}</button>)}
              </div>
            </div>
            {REACCION_APARATOS.map((a) => (
              <div className="field" key={a.id}>
                <span><Ico n={a.ico} /> {a.nombre}</span>
                <div className="chips" role="group" aria-label={`${a.nombre} en la ${quien}`}>
                  {a.sintomas.map(([k, l]) => { const on = (x.sintomas ?? []).includes(k); return <button type="button" key={k} className={'chip ' + (on ? 'on' : '') + (REACCION_ALARMA.includes(k) ? ' alerta' : '')} aria-pressed={on} onClick={() => tocar(i, x, k)}>{l}</button> })}
                </div>
              </div>
            ))}
            {alarma && <div className="notice small"><Ico n="aviso" /> Falta de aire, garganta cerrada, hinchazón de labios o párpados o sensación de desmayo tras comer pueden ser una reacción grave: llama al 112 sin esperar.</div>}
            {aps.length > 0 && <p className="muted small">Aparatos afectados: <strong>{aps.length}</strong> ({aps.map((a) => a.nombre.toLowerCase()).join(', ')}).</p>}
            <label className="field">
              <span><Ico n="nota" /> Otros signos y síntomas</span>
              <textarea rows={2} aria-label={`Otros signos y síntomas de la ${quien}`} placeholder="Lo que notaste con tus palabras" value={x.otros ?? ''} onChange={(e) => poner(i, { otros: e.target.value || null })} />
            </label>
            <div className="escala-fila">
              <span>Intensidad</span>
              <div className="seg escala fina diez" role="group" aria-label={`Intensidad de la ${quien}, de 1 a 10`}>
                {DIEZ.map((k) => <button type="button" key={k} className={x.intensidad === k ? 'on' : ''} aria-pressed={x.intensidad === k} onClick={() => poner(i, { intensidad: x.intensidad === k ? null : k })}>{k}</button>)}
              </div>
            </div>
            <div className="field">
              <span>Duración</span>
              <CampoTiempo t={x.duracion} unidades={['min', 'h']} label={`Duración de la ${quien}`} poner={(t) => poner(i, { duracion: t })} />
            </div>
            <label className="field">
              <span><Ico n="suplementos" /> Qué hice o tomé, y si mejoró</span>
              <textarea rows={2} aria-label={`Qué hice en la ${quien}`} placeholder="Antihistamínico, tumbarme, hidratarme… ¿a los cuántos minutos mejoré?" value={x.hice ?? ''} onChange={(e) => poner(i, { hice: e.target.value || null })} />
            </label>
            <label className="field">
              <span><Ico n="nota" /> Notas</span>
              <textarea rows={2} aria-label={`Notas de la ${quien}`} placeholder="Fase del ciclo, estrés, calor, ejercicio, alcohol, si me sacaron analítica…" value={x.notas ?? ''} onChange={(e) => poner(i, { notas: e.target.value || null })} />
            </label>
            <div className="row epi-guardar">
              <button type="button" className="btn sm" aria-label={`Guardar y plegar la ${quien}`} onClick={() => poner(i, { guardado: true })}>Guardar</button>
            </div>
          </div>
        )
      })}
      <div className="row" style={{ marginTop: '.5rem' }}>
        <button type="button" className="btn sm secondary" onClick={nueva}>+ Nueva reacción</button>
      </div>
    </div>
  )
}
