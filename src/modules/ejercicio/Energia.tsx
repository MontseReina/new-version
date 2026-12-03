import { useEffect, useMemo, useState } from 'react'
import { addDays } from '../../lib/dates'
import { listDaily } from '../../store/repo'
import { infoDia } from '../ciclo/logica'
import { useCiclo } from '../ciclo/useCiclo'
import { Explica, Mano } from '../oura/graficos'
import type { OuraDia } from '../oura/tipos'
import { energiaDelDia, previosDe } from './energia'

/** Energía del día (pacing), arriba de Ejercicio: el semáforo y, debajo, cada dato con su observación. */
export function EnergiaDelDia({ date }: { date: string }) {
  const [filas, setFilas] = useState<{ day: string; value: OuraDia }[] | null>(null)
  useEffect(() => {
    let alive = true
    setFilas(null)
    listDaily<OuraDia>('oura', addDays(date, -31), date).then((r) => alive && setFilas(r), () => alive && setFilas([]))
    return () => { alive = false }
  }, [date])
  const { modelo, mapa } = useCiclo()
  const info = infoDia(modelo, mapa, date)
  const e = useMemo(() => {
    if (!filas) return null
    const por = new Map(filas.map((r) => [r.day, r.value]))
    return energiaDelDia(por.get(date) ?? null, previosDe(filas, date), por.get(addDays(date, -1)) ?? null, info?.fase ?? null, !!info?.critica)
  }, [filas, date, info?.fase, info?.critica])

  if (!e) return <div className="card energia"><p className="muted small" style={{ margin: 0 }}>Cargando la energía de hoy…</p></div>
  return (
    <div className={'card energia ' + (e.color ?? '')}>
      <div className="energia-cab">
        <span className={'energia-luz ' + (e.color ?? 'gris')} aria-hidden="true" />
        <div>
          <div className="muted small">Energía para hoy · pacing</div>
          <strong className="energia-titulo">{e.titulo}</strong>
        </div>
      </div>
      <p className="small energia-consejo">{e.consejo}</p>
      <ul className="energia-factores">
        {e.factores.map((f) => (
          <li key={f.id}>
            <div className="row between small"><strong>{f.nombre}</strong><span><Mano n={f.nivel} /></span></div>
            <div className="small">{f.valor}</div>
            <div className="muted small">{f.texto}</div>
          </li>
        ))}
      </ul>
      <Explica titulo="¿Cómo se calcula?">
        <ul>
          <li>Cada dato se compara con tu media de los 30 días anteriores (la disposición, con los rangos de Oura: 85 o más, bien; 70–84, correcto; menos de 70, a vigilar).</li>
          <li>Verde si casi todo está bien; ámbar si hay datos regulares o alguno malo; rojo si varios están mal o la disposición baja de 60.</li>
          <li>Es orientativo: si te encuentras peor de lo que dice, manda cómo te encuentras. El reloj Huawei no manda a Apple Salud ninguna puntuación de energía, por eso no entra.</li>
        </ul>
      </Explica>
    </div>
  )
}
