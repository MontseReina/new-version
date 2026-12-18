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
    <div className="hist-dia">
      <div className="row between">
        <strong>Histamina</strong>
        <span className="hist-dia-der">{h.tomas > 0 && <strong>{NOMBRE_COLOR[h.color]}</strong>}<Semaforo color={h.tomas ? h.color : null} de="día entero" tumbado /></span>
      </div>
      {h.tomas === 0
        ? <div className="muted small">Toca abajo lo que vayas comiendo y se calcula sola.</div>
        : <>
          <Cuenta l={h.luces} />
          {h.conH.length > 0 && <div className="muted small">Suman: {h.conH.map((c) => `${c.que} (${c.toma.toLowerCase()})`).join(', ')}.</div>}
        </>}
    </div>
  )
}
