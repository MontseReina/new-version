import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { addDays, todayStr } from '../../lib/dates'
import { listDaily } from '../../store/repo'
import { infoDia } from '../ciclo/logica'
import { useCiclo } from '../ciclo/useCiclo'
import { useEpisodios } from '../ciclo/useEpisodios'
import { finToma } from '../nutricion/histamina'
import type { NutriDia } from '../nutricion/logica'
import { PREVIOS } from '../sintomas/pistas'
import { aMinutos, conclusion, PATRONES, type Dias, type SamaDia, type Situado } from './logica'

const ANCHO = 326
/** Episodios como puntos apilados sobre una línea; `x` va de 0 a 1. */
function Puntos({ xs, etiquetas, sombra, label }: { xs: number[]; etiquetas: [number, string, 'start' | 'middle' | 'end'][]; sombra?: [number, number]; label: string }) {
  const pilas = new Map<number, number>()
  const pts = [...xs].sort((a, b) => a - b).map((x) => { const col = Math.min(20, Math.floor(x * 21)); const n = pilas.get(col) ?? 0; pilas.set(col, n + 1); return { cx: 8 + (col / 20) * (ANCHO - 16), n } })
  const alto = Math.max(4, ...pilas.values()) * 15 + 6
  return (
    <svg className="sama-puntos" viewBox={`0 0 ${ANCHO} ${alto + 24}`} role="img" aria-label={label}>
      {sombra && <rect className="sombra" x={sombra[0] * ANCHO} y={0} width={(sombra[1] - sombra[0]) * ANCHO} height={alto} rx={6} />}
      {pts.map((p, i) => <circle key={i} cx={p.cx} cy={alto - 9 - p.n * 15} r={6.5} />)}
      <line x1={0} x2={ANCHO} y1={alto} y2={alto} />
      {etiquetas.map(([x, t, a]) => <text key={t} x={x * ANCHO} y={alto + 18} textAnchor={a}>{t}</text>)}
    </svg>
  )
}
function Barra({ t, d, n, total }: { t: string; d?: string; n: number; total: number }) {
  return (
    <div className="sama-patron">
      <div className="row between"><strong>{t}</strong><strong>{n} de {total}</strong></div>
      <div className="barra"><i style={{ width: `${(n / total) * 100}%` }} /></div>
      {d && <span className="muted small">{d}</span>}
    </div>
  )
}

/** Cuándo llegan los episodios de Disautonomía de los últimos 30 días. Recuentos, no diagnósticos. */
export function Patron() {
  const hoy = todayStr()
  const desde = addDays(hoy, -29)
  const ep = useEpisodios(desde, hoy)
  const { modelo, mapa } = useCiclo()
  const [nutri, setNutri] = useState<{ [d: string]: NutriDia }>({})
  const [sama, setSama] = useState<Dias>({})
  useEffect(() => {
    let alive = true
    listDaily<NutriDia>('nutricion', addDays(desde, -1), hoy).then((r) => alive && setNutri(Object.fromEntries(r.map((x) => [x.day, x.value]))), () => {})
    listDaily<SamaDia>('sama', desde, hoy).then((r) => alive && setSama(Object.fromEntries(r.map((x) => [x.day, x.value]))), () => {})
    return () => { alive = false }
  }, [desde, hoy])
  const xs = useMemo<Situado[]>(() => ep.lista.map((e) => {
    const fin = (d: string, resta: number) => Object.values(nutri[d]?.tomas ?? {}).flatMap((t) => { const m = finToma(t); return m == null ? [] : [m - resta] })
    const i = infoDia(modelo, mapa, e.dia)
    return { e, min: aMinutos(e.hora), diaCiclo: i?.dia ?? null, critica: !!i?.critica, comidas: [...fin(e.dia, 0), ...fin(addDays(e.dia, -1), 1440)], nuevo: !!sama[e.dia]?.nuevo?.trim() }
  }), [ep.lista, nutri, sama, modelo, mapa])

  const total = xs.length
  if (!total) return <div className="card sint-grupo"><h3>Últimos 30 días</h3><p className="muted" style={{ margin: 0 }}>Sin episodios anotados en Disautonomía.</p></div>
  const conHora = xs.filter((x) => x.min != null), conCiclo = xs.filter((x) => x.diaCiclo != null)
  const largo = Math.max(modelo.media, ...conCiclo.map((x) => x.diaCiclo!))
  const cuentas = PATRONES.map((p) => ({ ...p, n: xs.filter(p.si).length }))
  const conPrevios = xs.filter((x) => x.e.previos.length)
  const previos = PREVIOS.map((o) => ({ ...o, n: conPrevios.filter((x) => x.e.previos.includes(o.id)).length })).filter((o) => o.n).sort((a, b) => b.n - a.n)
  const fin = conclusion(cuentas, total)
  return (
    <>
      <p className="muted small">Últimos 30 días · {total} {total === 1 ? 'episodio' : 'episodios'} de Disautonomía</p>
      <div className="card sint-grupo">
        <h3>A qué hora llegan</h3>
        <Puntos xs={conHora.map((x) => x.min! / 1440)} label={`Episodios por hora: ${conHora.map((x) => x.e.hora).join(', ') || 'ninguno con hora'}`} etiquetas={[[0, '0 h', 'start'], [1 / 3, '8 h', 'middle'], [2 / 3, '16 h', 'middle'], [1, '24 h', 'end']]} />
        {conHora.length < total && <p className="muted small" style={{ marginBottom: 0 }}>{total - conHora.length} sin hora anotada.</p>}
      </div>
      <div className="card sint-grupo">
        <h3>En qué día del ciclo</h3>
        {conCiclo.length ? <>
          <Puntos xs={conCiclo.map((x) => (x.diaCiclo! - 1) / largo)} label={`Episodios por día del ciclo: ${conCiclo.map((x) => x.diaCiclo).join(', ')}`} sombra={modelo.critica > 0 ? [Math.max(0, modelo.media - modelo.critica) / largo, modelo.media / largo] : undefined}
            etiquetas={[[0, 'Día 1', 'start'], [.5, `Día ${Math.round(largo / 2)}`, 'middle'], [1, `Día ${largo}`, 'end']]} />
          {modelo.critica > 0 && <p className="muted small" style={{ marginBottom: 0 }}><i className="sama-punto sombra" /> {modelo.critica} días antes de la regla, en un ciclo medio</p>}
        </> : <p className="muted small" style={{ margin: 0 }}>Sin reglas registradas para situarlos.</p>}
      </div>
      <div className="card sint-grupo">
        <h3>Mis patrones</h3>
        {cuentas.map((p) => <Barra key={p.id} t={p.t} d={p.d} n={p.n} total={total} />)}
        <p className="muted small" style={{ marginBottom: 0 }}>Un episodio puede contar en varios.</p>
      </div>
      <div className="card sint-grupo">
        <h3>Qué había pasado antes</h3>
        {previos.map((o) => <Barra key={o.id} t={o.t} n={o.n} total={conPrevios.length} />)}
        <p className="muted small" style={{ marginBottom: 0 }}>{conPrevios.length ? `De ${conPrevios.length} ${conPrevios.length === 1 ? 'episodio' : 'episodios'} con botones marcados. Uno suelto no señala nada: hace falta que se repita.` : 'Saldrá cuando marques «Qué había pasado antes» en los episodios.'}</p>
      </div>
      <div className="card accent">
        <h3 className="sama-h">Lo que dicen mis datos</h3>
        <p><strong>{fin.titulo}</strong> {fin.pie}</p>
        <Link className="btn sm secondary block" to="/evaluaciones">Informe para el médico</Link>
      </div>
    </>
  )
}
