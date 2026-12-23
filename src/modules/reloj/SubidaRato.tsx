import { PASOS_ANDANDO, SUBIDA_POTS, conSigno, type Subida } from './subida'

/** «Antes 72 → 118 · +46» de una taquicardia del reloj, y si la subida llega a +30 y se mantiene. */
export function SubidaRato({ s, pico }: { s: Subida | null; pico: number }) {
  if (!s) return <p className="subida small muted">Sin lecturas del reloj en los 30 minutos previos: no se puede comparar.</p>
  const alta = s.dif >= SUBIDA_POTS
  const pasos = [
    s.pasosAntes != null ? `${s.pasosAntes} pasos antes` : null,
    s.pasosDurante != null ? `${s.pasosDurante} pasos en los 10 min siguientes` : null,
  ].filter(Boolean).join(' · ')
  return (
    <div className={'subida' + (s.mantenida ? ' mantenida' : alta ? ' alta' : '')}>
      <div className="subida-cifras">
        <span><small>Antes</small><b>{s.antes}</b></span>
        <span aria-hidden="true" className="subida-flecha">→</span>
        <span><small>Máximo</small><b>{pico}</b></span>
        <span className="subida-dif"><small>Diferencia</small><b>{conSigno(s.dif)}</b></span>
      </div>
      <p className="small">
        {s.mantenida ? <><b>Sube {SUBIDA_POTS} o más y se mantiene</b> ({s.altas} de {s.lecturas} lecturas en 10 min).</>
          : alta ? <><b>Sube {SUBIDA_POTS} o más, pero no se mantiene</b> ({s.altas} de {s.lecturas} lecturas en 10 min).</>
          : <>No llega a +{SUBIDA_POTS}.</>}
        {s.pasosDurante != null && s.pasosDurante > PASOS_ANDANDO && <> <b>Andando:</b> el esfuerzo también sube el pulso.</>}
      </p>
      {pasos && <p className="small muted">{pasos}</p>}
    </div>
  )
}
