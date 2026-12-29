import { NOMBRE_COLOR, type ColorH, type DiaH, type Luces } from './histamina'

const LUCES: ColorH[] = ['rojo', 'amarillo', 'verde']

/** Semáforo de tres luces. Sin color (nada anotado), apagado. */
export function Semaforo({ color, de, tumbado }: { color: ColorH | null; de: string; tumbado?: boolean }) {
  const txt = color ? NOMBRE_COLOR[color] : 'Sin anotar'
  return (
    <span className={'semaforo' + (tumbado ? ' tumbado' : '')} role="img" aria-label={`Histamina, ${de}: ${txt.toLowerCase()}`} title={txt}>
      {LUCES.map((c) => <i key={c} className={c + (c === color ? ' on' : '')} />)}
    </span>
  )
}

/** Cuántos alimentos hay de cada luz. */
export function Cuenta({ l }: { l: Luces }) {
  return (
    <span className="luces">
      {([['verde', 'verdes'], ['amarillo', 'ámbar'], ['rojo', 'rojos']] as const).map(([c, n]) => (
        <span key={c} aria-label={`${l[c]} ${n}`}><i className={'luz ' + c} aria-hidden="true" />{l[c]}</span>
      ))}
    </span>
  )
}

/** Histamina del día, debajo de la proteína efectiva. */
export function HistaminaDia({ h }: { h: DiaH }) {
  return (
    <div className="card nutri-tile hist-tile">
      <strong>Histamina</strong>
      <div className="hist-tile-luz"><Semaforo color={h.tomas ? h.color : null} de="día entero" /></div>
      {h.tomas === 0
        ? <span className="muted small">Se calcula sola al anotar lo que comes</span>
        : <span className="small"><strong>{NOMBRE_COLOR[h.color]}</strong><Cuenta l={h.luces} /></span>}
    </div>
  )
}
