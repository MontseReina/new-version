import { useEffect, useMemo, useState } from 'react'
import { addDays } from '../../lib/dates'
import { listDaily } from '../../store/repo'
import { infoDia } from '../ciclo/logica'
import { useCiclo } from '../ciclo/useCiclo'
import { useEpisodios } from '../ciclo/useEpisodios'
import { valoracionVfc30, valoracionVfcNoche } from '../oura/analisis'
import { BarrasDias, Curva, Explica, ExplicaVfcDisautonomia, Mano, Observacion, type Nivel } from '../oura/graficos'
import type { OuraDia } from '../oura/tipos'
import { VfcNoche } from './PulsoDelDia'
import type { RelojDia } from './tipos'
import { VfcDias } from './VfcDias'
import { Ico } from '../../components/Icono'

const media = (xs: (number | null | undefined)[]) => { const ok = xs.filter((x): x is number => x != null); return ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : null }
const num = (v?: number | null) => (v == null ? '—' : Math.round(v).toLocaleString('es-ES'))

/**
 * Hoja «VFC» de Disautonomía (desde la 0.37.0): la variabilidad de la frecuencia cardíaca en un solo sitio.
 * Arriba, la noche del día (reloj y Oura) y las lecturas del reloj; después, lo que dice Oura de esa noche y de sus
 * 30 días (lo mismo que en el área Oura Ring); y abajo, día a día con los episodios (7 días por defecto).
 */
export function HojaVfc({ date, reloj, relojAyer, oura }: { date: string; reloj: RelojDia | null; relojAyer: RelojDia | null; oura: OuraDia | null }) {
  const [filas, setFilas] = useState<{ day: string; value: OuraDia }[]>([])
  useEffect(() => {
    let alive = true
    listDaily<OuraDia>('oura', addDays(date, -60), date).then((r) => alive && setFilas(r), () => alive && setFilas([]))
    return () => { alive = false }
  }, [date])
  const { modelo, mapa } = useCiclo()
  const faseDe = (day: string) => infoDia(modelo, mapa, day)?.fase ?? null
  const porDia = useMemo(() => Object.fromEntries(filas.map((r) => [r.day, r.value])), [filas])
  const n = oura?.noche
  const m30 = media(filas.filter((r) => r.day >= addDays(date, -30) && r.day < date).map((r) => r.value.noche?.vfc_media))
  const nivel: Nivel | null = n?.vfc_media == null || m30 == null ? null : n.vfc_media - m30 >= 2 ? 'bien' : n.vfc_media - m30 <= -5 ? 'mal' : 'regular'
  const lecturas = reloj?.vfc ?? []
  const vNoche = valoracionVfcNoche(porDia, date)
  const epis = useEpisodios(addDays(date, -31), date)
  const v30 = valoracionVfc30(filas, date, faseDe, epis.lista.map((e) => e.dia))
  const ult30 = filas.filter((r) => r.day > addDays(date, -30) && r.day <= date && r.value.noche?.vfc_media != null).map((r) => ({ day: r.day, y: r.value.noche!.vfc_media! }))

  return (
    <>
      <div className="card pulso-dia">
        <h3 style={{ margin: 0 }}><Ico n="disautonomia" /> Variabilidad del día</h3>
        <VfcNoche reloj={reloj} oura={oura} relojAyer={relojAyer} />
        <div className="grid2" style={{ marginTop: '.4rem' }}>
          <div><div className="muted small">Oura · media de la noche</div><strong className="ej-num">{n?.vfc_media != null ? `${n.vfc_media} ms` : '—'}</strong> <Mano n={nivel} />{m30 != null && <div className="muted small">tu media de 30 días: {num(m30)} ms</div>}</div>
          <div><div className="muted small">Reloj · media del día</div><strong className="ej-num">{lecturas.length ? `${num(media(lecturas.map((p) => p[1])))} ms` : '—'}</strong>{lecturas.length > 0 && <div className="muted small">{lecturas.length} {lecturas.length === 1 ? 'lectura' : 'lecturas'}</div>}</div>
        </div>
        {lecturas.length > 0 && <p className="small" style={{ marginBottom: 0 }}>Lecturas del reloj: {lecturas.map(([h, ms]) => `${h} · ${ms} ms`).join(' — ')}</p>}
        {!n?.vfc_media && !lecturas.length && <p className="muted small">Sin variabilidad del reloj ni de Oura este día.</p>}
      </div>

      {(n?.vfc5 || vNoche.length > 0 || ult30.length > 0) && (
        <div className="card pulso-dia">
          <h3 style={{ margin: 0 }}><Ico n="oura" /> Lo que dice Oura</h3>
          {n?.vfc5 && n.dormir && <Curva titulo="Variabilidad de la noche (Oura)" valores={n.vfc5} inicio={n.dormir} paso={5} unidad="ms" color="var(--green)" />}
          {vNoche.length > 0 && <Observacion>{vNoche.map((t, i) => <p key={i}>{t}</p>)}</Observacion>}
          <BarrasDias titulo="Variabilidad media, 30 días" puntos={ult30} unidad="ms" lineas={m30 != null ? [{ y: Math.round(m30), texto: 'media' }] : []} colorDe={() => 'var(--green)'} />
          {v30.length > 0 ? <Observacion>{v30.map((t, i) => <p key={i}>{t}</p>)}</Observacion> : <p className="muted small">La observación de los 30 días sale cuando haya al menos 10 noches con variabilidad.</p>}
          <ExplicaVfcDisautonomia />
          <Explica>
            <p><b>Variabilidad (VFC)</b>: cuánto cambia el tiempo entre un latido y el siguiente, en milisegundos. Refleja el equilibrio del sistema nervioso autónomo: más alta, más modo descanso y recuperación; más baja, más modo alerta. Cada persona tiene su rango, así que compárala solo con tu media.</p>
            <p>La del reloj y la de Oura se calculan de forma distinta: compáralas por si suben o bajan a la vez, no por la cifra.</p>
          </Explica>
        </div>
      )}

      <VfcDias hasta={date} />
    </>
  )
}
