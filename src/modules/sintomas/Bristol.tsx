import type { ReactNode } from 'react'
import { BRISTOL } from './logica'

/** Escala de Bristol con dibujos de línea (1 = bolas duras … 7 = líquida). Desde la 0.55.0, en trazo como el resto
 *  de los iconos (antes, formas rellenas); el color lo pone el botón. */
const FORMAS: ReactNode[] = [
  <>{[[9, 13], [21, 11], [32, 15], [14, 25], [27, 26]].map(([x, y]) => <circle key={x + '-' + y} cx={x} cy={y} r={4.5} />)}</>,
  <path d="M8 26a5 5 0 0 1-1-9 5 5 0 0 1 7-4 5 5 0 0 1 8 0 5 5 0 0 1 8 1 5 5 0 0 1 3 8 5 5 0 0 1-6 5 5 5 0 0 1-8 0 5 5 0 0 1-7 0 5 5 0 0 1-4-1z" />,
  <><rect x={4} y={12} width={32} height={13} rx={6.5} />{[11, 17, 23, 29].map((x) => <path key={x} d={`M${x} 12.5v5`} />)}</>,
  <rect x={4} y={12} width={32} height={13} rx={6.5} />,
  <>{[[9, 13], [23, 11], [31, 23], [15, 25]].map(([x, y]) => <ellipse key={x + '-' + y} cx={x} cy={y} rx={6} ry={4.5} />)}</>,
  <path d="M6 22c2-8 8-10 14-8s10-2 14 4c2 4-2 9-8 9s-9 3-14 1c-4-1-7-3-6-6z" strokeDasharray="3.5 3" />,
  <path d="M4 13c5-4 11 4 16 0s11-2 16 2M4 20c5-4 11 4 16 0s11-2 16 2M4 27c5-4 11 4 16 0s11-2 16 2" />,
]

export function Bristol({ value, onChange }: { value: number | null | undefined; onChange: (v: number | null) => void }) {
  return (
    <div>
      <div className="bristol">
        {FORMAS.map((dibujo, i) => {
          const n = i + 1
          const on = value === n
          return (
            <button key={n} type="button" className={on ? 'on' : ''} aria-pressed={on} onClick={() => onChange(on ? null : n)} title={BRISTOL[n]} aria-label={`Bristol ${n}: ${BRISTOL[n]}`}>
              <svg className="bristol-dibujo" viewBox="0 0 40 36" width="40" height="36" aria-hidden="true">{dibujo}</svg>
              <span>{n}</span>
            </button>
          )
        })}
      </div>
      {value ? <div className="muted small">Tipo {value}: {BRISTOL[value]}</div> : null}
    </div>
  )
}
