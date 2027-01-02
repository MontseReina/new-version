import { useState } from 'react'
import { aporte } from './bascula'
import { CUANTO, metaDeToma, parteComida, propuestas } from './energia'
import { fmtKcal, kcalOtro } from './kcal'
import type { NutriCfg, TomaDef, TomaDia } from './logica'

/** Margen por debajo de lo que toca a la toma con el que ya no se propone añadir nada. */
const MARGEN_KCAL = 40
/** Cuando ya llega, se sigue ofreciendo un extra sencillo hasta pasar de lo que toca en esta cantidad. Nunca es un tope. */
const EXTRA_KCAL = 100

/** Energía de la toma que se está apuntando (0.68.0): lo dicho, lo que falta para lo que le toca y qué añadir
 *  para llegar, con otra opción si no se tiene o no gusta. Debajo, cuánto se ha comido. Es un suelo, nunca un tope. */
export function Energia({ cfg, defs, t, x, poner }: { cfg: NutriCfg; defs: TomaDef[]; t: TomaDef; x?: TomaDia; poner: (p: TomaDia) => void }) {
  const [fuera, setFuera] = useState<string[]>([])
  const alim = x?.alim ?? []
  const meta = metaDeToma(cfg, defs, t.id)
  if (meta == null || x?.estado === 'no' || (!alim.length && !x?.otro?.trim())) return null
  const dicho = aporte(alim).kcal + kcalOtro(t, { otro: x?.otro }).total
  const parte = parteComida(x)
  const falta = meta - dicho
  const lista = propuestas(alim, fuera)
  const p = lista[0]
  return (
    <div className="toma-energia">
      <div className="small">Unas <strong>{fmtKcal(dicho)} kcal</strong> de las {fmtKcal(meta)} de {t.nombre.toLowerCase()}.</div>
      {falta <= MARGEN_KCAL ? (
        <>
          <div className="energia-msg ok">✓ Llegas a lo de esta toma.{p && -falta < EXTRA_KCAL ? '' : ' No hace falta añadir nada.'}</div>
          {p && -falta < EXTRA_KCAL && (
            <>
              <div className="small">Si te cabe, puedes sumar algo más con {p.tecla.nombre}{p.racion ? `: ${p.racion}` : ''} <span className="muted">(unas {fmtKcal(p.kcal)} kcal)</span></div>
              <div className="row">
                <button type="button" className="btn sm secondary" onClick={() => poner({ alim: [...alim, { id: p.tecla.id }] })}>Añadirlo a la toma</button>
                <button type="button" className="btn sm secondary" onClick={() => setFuera((f) => [...f, p.tecla.id])}>Otra opción</button>
              </div>
            </>
          )}
        </>
      ) : p ? (
        <>
          <div className="energia-msg">Añade {p.tecla.nombre}{p.racion ? `: ${p.racion}` : ''} <span className="muted small">(unas {fmtKcal(p.kcal)} kcal; faltan {fmtKcal(falta)})</span></div>
          <div className="row">
            <button type="button" className="btn sm" onClick={() => poner({ alim: [...alim, { id: p.tecla.id }] })}>Añadirlo a la toma</button>
            <button type="button" className="btn sm secondary" onClick={() => setFuera((f) => [...f, p.tecla.id])}>No lo tengo o no me gusta: otra opción</button>
          </div>
        </>
      ) : (
        <div className="row">
          <span className="small">Faltan unas {fmtKcal(falta)} kcal y no quedan más opciones que proponer.</span>
          {fuera.length > 0 && <button type="button" className="btn sm secondary" onClick={() => setFuera([])}>Volver a ver las opciones</button>}
        </div>
      )}
      <div className="small muted">¿Cuánto te has comido?</div>
      <div className="seg sm" role="group" aria-label={`Cuánto te has comido de ${t.nombre}`}>
        {CUANTO.map(([e, nombre]) => {
          const on = x?.estado === e || (e === 'entera' && !x?.estado)
          return <button type="button" key={e} className={on ? 'on' : ''} aria-pressed={on} onClick={() => poner({ estado: e })}>{on ? '✓ ' : ''}{nombre}</button>
        })}
      </div>
      {parte < 1 && <div className="small">Comido: unas <strong>{fmtKcal(dicho * parte)} kcal</strong> de las {fmtKcal(dicho)} dichas.</div>}
    </div>
  )
}
