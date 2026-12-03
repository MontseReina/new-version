import { useState } from 'react'
import { CLASES_H, MARCAS_H, NOMBRE_COLOR, cuentaH, type ClaseH, type DiaH, type TomaH } from './histamina'
import type { NutriCfg, TomaDia } from './logica'

const COLOR_CLASE: { [k in ClaseH]: string } = { mb: 'verde', b: 'verde', g: 'amarillo', a: 'rojo' }
const siguiente = (c: ClaseH): ClaseH => CLASES_H[(CLASES_H.findIndex(([k]) => k === c) + 1) % CLASES_H.length][0]
const mayus = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

/** Semáforo de histamina del día, arriba de Nutrición junto a la proteína y las kilocalorías. */
export function HistaminaDia({ h }: { h: DiaH }) {
  return (
    <div className="hist-dia">
      <div className="row between">
        <strong>Histamina</strong>
        <span className="vaso-total"><span className={'dot ' + h.color} />{NOMBRE_COLOR[h.color]}</span>
      </div>
      <div className="muted small">
        {h.tomas === 0
          ? 'Se calcula con las tomas que marques como hechas.'
          : h.conH.length === 0
            ? `Todo muy bajo o bajo en histamina (${h.tomas} ${h.tomas === 1 ? 'toma' : 'tomas'}).`
            : <>{h.conH.length} con histamina: {h.conH.map((c) => `${c.que} (${c.toma.toLowerCase()})`).join(', ')}.</>}
      </div>
    </div>
  )
}

/**
 * Histamina de una toma: color, lo que cuenta y, al desplegar, todos los alimentos leídos (un toque cambia su clase
 * y se recuerda), las marcas de riesgo y un campo para añadir un alimento que no reconoce.
 */
export function HistaminaToma({ h, x, cfg, guardarCfg, poner, nombre }: {
  h: TomaH; x?: TomaDia; cfg: NutriCfg; guardarCfg: (p: Partial<NutriCfg>) => Promise<void>; poner: (p: TomaDia) => void; nombre: string
}) {
  const [nuevo, setNuevo] = useState('')
  const [clase, setClase] = useState<ClaseH>('b')
  if (!h.hay && !(x?.hist?.length)) return null
  const reclasificar = (alimento: string, c: ClaseH) => void guardarCfg({ histamina: { ...(cfg.histamina ?? {}), [alimento]: c } })
  const marcas = x?.hist ?? []
  const anadir = () => {
    const n = nuevo.trim().toLowerCase()
    if (!n) return
    reclasificar(n, clase)
    setNuevo('')
  }
  return (
    <details className="hist-toma">
      <summary className="small">
        <span className={'dot ' + h.color} />
        Histamina: {h.conH.length ? h.conH.join(', ') : 'nada con histamina'}
      </summary>
      <div className="hist-cuerpo">
        <div className="muted small">Lo que se lee de {x?.otro?.trim() ? 'lo que has escrito en «Otro»' : 'los platos'}. Toca un alimento para cambiar su clase; se recuerda para siempre.</div>
        <div className="chips" style={{ marginTop: '.3rem' }}>
          {h.alimentos.map((a) => (
            <button type="button" key={a.nombre} className={'chip hist-chip ' + COLOR_CLASE[a.clase]} title="Toca para cambiar la clase"
              aria-label={`${a.nombre}: ${CLASES_H.find(([k]) => k === a.clase)![1]}. Toca para cambiar`} onClick={() => reclasificar(a.nombre, siguiente(a.clase))}>
              <span className={'dot ' + COLOR_CLASE[a.clase]} />{mayus(a.nombre)} · {CLASES_H.find(([k]) => k === a.clase)![1].toLowerCase()}{cuentaH(a.clase) ? ' ⚠️' : ''}
            </button>
          ))}
          {!h.alimentos.length && <span className="muted small">No reconoce ningún alimento. Añádelo abajo.</span>}
        </div>
        <div className="chips" style={{ marginTop: '.4rem' }} role="group" aria-label={`Marcas de riesgo de ${nombre}`}>
          {MARCAS_H.map(([k, l]) => { const on = marcas.includes(k); return <button type="button" key={k} className={'chip ' + (on ? 'on alerta' : '')} aria-pressed={on} onClick={() => poner({ hist: on ? marcas.filter((m) => m !== k) : [...marcas, k] })}>{l}</button> })}
        </div>
        <div className="row hist-anadir" style={{ marginTop: '.4rem' }}>
          <input type="text" aria-label={`Alimento que falta en ${nombre}`} placeholder="¿Falta un alimento? Escríbelo" value={nuevo} onChange={(e) => setNuevo(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') anadir() }} />
          <select aria-label="Clase del alimento" value={clase} onChange={(e) => setClase(e.target.value as ClaseH)}>
            {CLASES_H.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <button type="button" className="btn sm secondary" disabled={!nuevo.trim()} onClick={anadir}>Añadir</button>
        </div>
      </div>
    </details>
  )
}
