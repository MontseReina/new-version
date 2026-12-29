import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { DateNav } from '../../components/DateNav'
import { Section , diaVacio } from '../../components/ui'
import { addDays, todayStr, weekStart } from '../../lib/dates'
import { getDaily, listDaily } from '../../store/repo'
import { useDaily } from '../../store/useDaily'
import { useSettings } from '../../store/useSettings'
import type { AnotacionesDia } from '../../components/Anotaciones'
import { infoDia } from '../ciclo/logica'
import { useCiclo } from '../ciclo/useCiclo'
import { diaH, NOMBRE_COLOR } from '../nutricion/histamina'
import type { NutriCfg, NutriDia } from '../nutricion/logica'
import { RESUMEN_ESTRES } from '../oura/tipos'
import { useOuraDia } from '../oura/useOuraDia'
import { abrirEnEpisodio } from '../sintomas/Disautonomia'
import { casillasSeguibles, cuboDesdeSignos, seguidoHoy, type SintDia } from '../sintomas/logica'
import { useGrupos } from '../sintomas/useGrupos'
import { cuboAuto, diaCerrado, mediaSemana, SENALES, sintomasDe, sintomasDelDia, totalCubo, uno, type Dias, type SamaCfg, type SamaDia } from './logica'
import { Patron } from './Patron'
import { Semana } from './Semana'

type Hoja = 'cubo' | 'semana' | 'patron'
const HOJAS: [Hoja, string][] = [['cubo', 'Cubo'], ['semana', 'Semana'], ['patron', 'Patrón']]
/** Se recuerda mientras la app está abierta, para no volver a Cubo al cambiar de día. */
let ultima: Hoja = 'cubo'

/** SAMA (desde la 0.50.0): Cubo (cada noche), Semana (cada domingo) y Patrón. Los episodios se anotan en Disautonomía. */
export default function Sama() {
  const date = useParams().date ?? todayStr()
  const [hoja, setHoja] = useState<Hoja>(ultima)
  return (
    <div>
      <h1>SAMA</h1>
      <nav className="hojas sama-hojas" role="tablist" aria-label="Hojas de SAMA">
        {HOJAS.map(([k, l]) => <button type="button" role="tab" key={k} aria-selected={hoja === k} className={'hoja' + (hoja === k ? ' on' : '')} onClick={() => { ultima = k; setHoja(k) }}>{l}</button>)}
      </nav>
      {hoja === 'cubo' ? <Cubo date={date} /> : hoja === 'semana' ? <Semana date={date} /> : <Patron />}
    </div>
  )
}

function Dibujo({ total }: { total: number | null }) {
  const t = total ?? 0
  return (
    <svg className={'sama-cubo ' + (t >= 20 ? 'alto' : t >= 10 ? 'medio' : 'bajo')} viewBox="0 0 140 150" role="img" aria-label={total == null ? 'Cubo sin puntuar' : `Cubo: ${total} de 30`}>
      <defs><clipPath id="sama-cubo"><path d="M14 34 L126 34 L110 142 L30 142 Z" /></clipPath></defs>
      <path className="asa" d="M22 34 C22 -4 118 -4 118 34" />
      <path className="fondo" d="M14 34 L126 34 L110 142 L30 142 Z" />
      <rect className="nivel" x="0" y={142 - (108 * t) / 30} width="140" height="150" clipPath="url(#sama-cubo)" />
      <path className="borde" d="M14 34 L126 34 L110 142 L30 142 Z" />
    </svg>
  )
}

function Cubo({ date }: { date: string }) {
  const nav = useNavigate()
  const { value: d, set, state, retry } = useDaily<SamaDia>('sama', date)
  const [cfg, saveCfg] = useSettings<SamaCfg>('sama')
  // El registro de Signos y síntomas del día: el cubo se lee de él y, si se cambia aquí algo marcado allí, se escribe allí.
  const { value: sint, set: setSint, state: estadoSint } = useDaily<SintDia>('sintomas', date)
  const { cfg: gruposCfg, todos } = useGrupos()
  // Un día ya puntuado enseña los síntomas con los que se puntuó.
  const sintomas = sintomasDelDia(d, cfg)
  const valor = (n: string) => d.cubo?.find((p) => p.n === n)?.v ?? null
  const leido = cuboDesdeSignos(sint, todos, sintomas)
  // Cubo automático (0.53.0): lo anotado en Signos y síntomas entra y se actualiza solo, sin botón.
  useEffect(() => {
    if (state === 'cargando' || state === 'error' || estadoSint === 'cargando' || estadoSint === 'error' || !cfg || !gruposCfg) return
    const c = cuboAuto(d, sint, todos, cfg, diaCerrado(date, todayStr(), cfg))
    if (c) set(c)
  }, [d, sint, state, estadoSint, cfg, gruposCfg, todos, set, date])
  const poner = (n: string, x: number) => {
    const v = Math.max(0, Math.min(10, x))
    const ids = leido.find((p) => p.n === n)?.ids ?? []
    // Marcado en Signos y síntomas: se cambia su intensidad allí, para que las dos pantallas digan lo mismo.
    if (ids.length) { setSint((a) => ({ fuerza: { ...(a.fuerza ?? {}), ...Object.fromEntries(ids.map((id) => [id, v])) } })); return }
    set((a) => ({ cubo: [...(a.cubo ?? []).filter((p) => p.n !== n), { n, v }].sort((p, q) => sintomas.indexOf(p.n) - sintomas.indexOf(q.n)), auto: (a.auto ?? []).filter((y) => y !== n) }))
  }
  const total = totalCubo(d)
  const deSignosCubo = leido.filter((p) => p.de.length > 0)
  const sinIntensidad = deSignosCubo.filter((p) => p.v == null)
  /** Noche sin nada marcado: se confirma con un toque (lo que falte cuenta 0). */
  const guardarCeros = () => set((a) => ({ cubo: sintomas.map((n) => ({ n, v: a.cubo?.find((p) => p.n === n)?.v ?? 0 })) }))
  const otros = (cfg?.otros ?? []).map((o) => ({ ...o, ...seguidoHoy(sint, o.id) }))
  const oura = useOuraDia(date)
  const est = oura?.estres
  const hayEstres = !!est && (est.resumen != null || est.alto_min != null || est.recuperacion_min != null)
  const faltan = sintomas.filter((s) => valor(s) == null).length

  const [antes, setAntes] = useState<{ n: number; media: number | null } | null>(null)
  useEffect(() => {
    let alive = true
    const lunes = addDays(weekStart(date), -7)
    setAntes(null)
    listDaily<SamaDia>('sama', lunes, addDays(lunes, 6)).then((r) => alive && setAntes(mediaSemana(Object.fromEntries(r.map((x) => [x.day, x.value])) as Dias, lunes)), () => {})
    return () => { alive = false }
  }, [date])
  const deSignos = Object.values(sint.sel ?? {}).flat()
  /** Señales que hoy están marcadas en Signos y síntomas (o que se marcaron aquí antes de la 0.52.0). */
  const leidas = SENALES.filter((o) => o.en.length && (o.en.some((x) => deSignos.includes(x)) || !!d.senales?.includes(o.id)))
  const horas = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} h ${String(Math.round(min % 60)).padStart(2, '0')}` : `${Math.round(min)} min`)
  const estado = state === 'cargando' ? 'Cargando…' : state === 'guardando' ? 'Guardando…' : state === 'error' ? 'Sin guardar' : diaVacio(d) ? 'Sin anotar' : 'Guardado'

  return (
    <>
      <DateNav date={date} base="/sama" sub={estado} />
      {state === 'error' && <div className="notice small">No se ha podido guardar. Revisa la conexión. <button type="button" className="btn sm secondary" onClick={() => void retry()}>Reintentar</button></div>}
      <button type="button" className="btn block sama-episodio" onClick={() => { abrirEnEpisodio(); nav('/disautonomia') }}>Tengo un episodio ahora ›</button>
      <fieldset className="sint" disabled={state === 'cargando' || !cfg}>
        <div className="card sint-grupo">
          <h3>🌅 Al despertar</h3>
          <div className="row between">
            <span>¿Descansada?</span>
            <div className="seg sama-sino" role="group" aria-label="¿Me he despertado descansada?">
              {([[true, 'Sí'], [false, 'No']] as const).map(([v, l]) => <button type="button" key={l} className={d.descansada === v ? 'on' : ''} aria-pressed={d.descansada === v} onClick={() => set({ descansada: d.descansada === v ? null : v })}>{l}</button>)}
            </div>
          </div>
        </div>

        <div className="card sint-grupo">
          <h3>🪣 Cómo está mi cubo esta noche</h3>
          <div className="sama-total">
            <Dibujo total={total} />
            <div>
              <div><strong className="sama-num">{total ?? '—'}</strong> <span className="muted">/ 30</span></div>
              <div className="muted small">{faltan > 0 && faltan < 3 ? `Falta${faltan > 1 ? 'n' : ''} ${faltan} por puntuar. ` : ''}{antes?.media != null ? <>Media de la semana anterior: <strong>{uno(antes.media)}</strong></> : 'Semana anterior sin puntuar'}</div>
            </div>
          </div>
          <div className="sama-auto" style={{ marginBottom: '.6rem' }}>
            {deSignosCubo.length ? <>
              <strong>Viene de Signos y síntomas</strong>
              <span className="muted small">{deSignosCubo.map((p) => `${p.n}: ${p.v ?? 'falta su intensidad'}`).join(' · ')}. Se actualiza solo; lo que no está marcado allí cuenta 0.</span>
              {sinIntensidad.length > 0 && <span className="muted small" style={{ display: 'block' }}>Falta una intensidad: ponla con la barra de abajo o en <Link to={'/signos/' + date}>Signos y síntomas</Link>.</span>}
            </> : total != null ? <span className="muted small">Hoy no hay nada del cubo marcado en <Link to={'/signos/' + date}>Signos y síntomas</Link>.</span> : <>
              <span className="muted small">Hoy no hay nada del cubo marcado en <Link to={'/signos/' + date}>Signos y síntomas</Link>. Si lo marcas allí, entra aquí solo. A las 12 de la noche, lo que no esté marcado cuenta 0.</span>
              <button type="button" className="btn block secondary" style={{ marginTop: '.5rem' }} onClick={guardarCeros}>Guardar ya un 0</button>
            </>}
          </div>
          {sintomas.map((s) => {
            const p = leido.find((x) => x.n === s)
            const v = valor(s) ?? (p?.de.length ? p.v : null)
            return (
              <div className="sama-sintoma" key={s}>
                <div className="row between"><strong>{s}</strong><strong className="sama-v">{v ?? '—'}</strong></div>
                <div className="sama-linea">
                  <button type="button" aria-label={`Bajar ${s}`} onClick={() => poner(s, (v ?? 0) - 1)}>−</button>
                  <input type="range" min={0} max={10} step={1} aria-label={s} aria-valuetext={v == null ? 'Sin puntuar' : String(v)} value={v ?? 0} onChange={(e) => poner(s, Number(e.target.value))} />
                  <button type="button" aria-label={`Subir ${s}`} onClick={() => poner(s, (v ?? 0) + 1)}>+</button>
                </div>
              </div>
            )
          })}
          <p className="muted small">0 nada · 10 lo peor. Para marcar un 0, toca −.</p>
          {otros.length > 0 && (
            <div className="sama-otros">
              <div className="muted small">También sigo · no suman al cubo</div>
              {otros.map((o) => <div className="row between" key={o.id}><span>{o.n}</span><strong className={o.on ? '' : 'muted'}>{!o.on ? 'no marcado hoy' : o.v == null ? 'marcado, sin intensidad' : `${o.v} / 10`}</strong></div>)}
              <div className="muted small">Se marcan, con su intensidad, en <Link to={'/signos/' + date}>Signos y síntomas</Link>.</div>
            </div>
          )}
        </div>

        <div className="card sint-grupo">
          <h3>📝 Mi día</h3>
          {/* Estrés (0.52.0): arriba, el que mide Oura; debajo, el que ella percibe (1 a 5), como hasta ahora. */}
          <div className="field"><span>Estrés del día</span>
            <div className="sama-auto">
              {hayEstres ? <>
                <strong>{est?.resumen ? RESUMEN_ESTRES[est.resumen] ?? 'Sin resumen todavía' : 'Sin resumen todavía'}</strong>
                <span className="muted small">{[est?.alto_min != null && `${horas(est.alto_min)} de estrés alto`, est?.recuperacion_min != null && `${horas(est.recuperacion_min)} de recuperación`].filter(Boolean).join(' · ')}{' · medido por Oura'}</span>
              </> : <span className="muted small">Oura todavía no tiene el estrés de este día.</span>}
            </div>
            <div className="muted small" style={{ marginTop: '.5rem' }}>Cómo lo he sentido yo</div>
            <div className="seg" role="group" aria-label="Estrés que he sentido, de 1 a 5">
              {[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} className={d.estres === n ? 'on' : ''} aria-pressed={d.estres === n} onClick={() => set({ estres: d.estres === n ? null : n })}>{n}</button>)}
            </div>
            <div className="muted small">1 nada · 5 muchísimo</div>
          </div>
          {/* Señales (0.52.0): las que tienen su casilla en Signos y síntomas se leen de allí; aquí solo se marcan las que no la tienen. */}
          <div className="field"><span>Señales de hoy</span>
            <div className="sama-auto">
              <strong>{leidas.length ? leidas.map((o) => o.t).join(' · ') : 'Ninguna marcada hoy'}</strong>
              <span className="muted small">De {SENALES.filter((o) => o.en.length).map((o) => o.t.toLowerCase()).join(', ')}. Se marcan en <Link to={'/signos/' + date}>Signos y síntomas</Link>.</span>
            </div>
            <div className="chips" style={{ marginTop: '.5rem' }}>
              {SENALES.filter((o) => !o.en.length).map((o) => {
                const on = !!d.senales?.includes(o.id)
                return <button type="button" key={o.id} className={'chip' + (on ? ' on' : '')} aria-pressed={on}
                  onClick={() => set((a) => ({ senales: a.senales?.includes(o.id) ? a.senales.filter((x) => x !== o.id) : [...(a.senales ?? []), o.id] }))}>{o.t}</button>
              })}
            </div>
          </div>
          <label className="field"><span>¿Algo nuevo hoy?</span>
            <input type="text" placeholder="Alimento, producto, lugar o dosis" value={d.nuevo ?? ''} onChange={(e) => set({ nuevo: e.target.value || null })} /></label>
          {/* «Una línea» se retira en la 0.52.0: solo se enseña en los días que ya la tienen escrita. */}
          {!!d.linea && <label className="field"><span>Una línea</span>
            <input type="text" value={d.linea ?? ''} onChange={(e) => set({ linea: e.target.value || null })} /></label>}
        </div>
      </fieldset>
      <Solo date={date} />
      <Section title="Cambiar o añadir síntomas">
        <Sintomas key={sintomasDe(cfg).join('|')} actuales={sintomasDe(cfg)} guardar={(x) => saveCfg({ sintomas: x })} />
        <Otros otros={cfg?.otros ?? []} casillas={casillasSeguibles(todos, sintomasDe(cfg))} guardar={(o) => saveCfg({ otros: o })} />
      </Section>
    </>
  )
}

function Sintomas({ actuales, guardar }: { actuales: string[]; guardar: (s: string[]) => Promise<void> }) {
  const [s, setS] = useState(actuales)
  const [msg, setMsg] = useState('')
  const limpios = s.map((x) => x.trim())
  const vale = limpios.every(Boolean) && new Set(limpios.map((x) => x.toLowerCase())).size === 3
  return (
    <>
      <h3 className="sama-h">Los tres del cubo</h3>
      <p className="muted small">Mejor siempre los mismos: así las semanas se pueden comparar. Los días ya puntuados no cambian.</p>
      {s.map((x, i) => <label className="field" key={i}><span>Síntoma {i + 1}</span><input type="text" value={x} onChange={(e) => setS(s.map((y, k) => (k === i ? e.target.value : y)))} /></label>)}
      <button type="button" className="btn sm" disabled={!vale} onClick={() => void guardar(limpios).then(() => setMsg('Guardado'), () => setMsg('No se ha podido guardar. Revisa la conexión.'))}>Guardar</button>
      {msg && <span className="muted small"> {msg}</span>}
    </>
  )
}

/** Otros síntomas que se siguen (0.53.0): se eligen entre las casillas de Signos y síntomas; no suman al cubo. */
function Otros({ otros, casillas, guardar }: { otros: { id: string; n: string }[]; casillas: { id: string; nombre: string; grupo: string }[]; guardar: (o: { id: string; n: string }[]) => Promise<void> }) {
  const [id, setId] = useState('')
  const [msg, setMsg] = useState('')
  const libres = casillas.filter((c) => !otros.some((o) => o.id === c.id))
  const grupos = [...new Set(libres.map((c) => c.grupo))]
  const cambiar = (o: { id: string; n: string }[]) => void guardar(o).then(() => setMsg(''), () => setMsg('No se ha podido guardar. Revisa la conexión.'))
  return (
    <div style={{ marginTop: '1.25rem' }}>
      <h3 className="sama-h">Otros síntomas que sigo</h3>
      <p className="muted small">Elige casillas de Signos y síntomas. Al marcarlas allí te pedirán su intensidad y se verán en SAMA cada noche, sin sumar al cubo: así el total de las semanas sigue siendo comparable.</p>
      {otros.map((o) => (
        <div className="row between sama-otro" key={o.id}><span>{o.n}</span><button type="button" className="btn sm secondary" aria-label={`Dejar de seguir ${o.n}`} onClick={() => cambiar(otros.filter((x) => x.id !== o.id))}>Quitar</button></div>
      ))}
      <label className="field"><span>Añadir un síntoma</span>
        <select value={id} onChange={(e) => setId(e.target.value)}>
          <option value="">Elige una casilla…</option>
          {grupos.map((g) => <optgroup key={g} label={g}>{libres.filter((c) => c.grupo === g).map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</optgroup>)}
        </select></label>
      <button type="button" className="btn sm" disabled={!id} onClick={() => { const c = libres.find((x) => x.id === id); if (c) { cambiar([...otros, { id: c.id, n: c.nombre }]); setId('') } }}>Añadir</button>
      {msg && <span className="muted small"> {msg}</span>}
    </div>
  )
}

/** Lo que ya está en otras áreas: día del ciclo, sueño, histamina y ejercicio. Solo se lee. */
function Solo({ date }: { date: string }) {
  const oura = useOuraDia(date)
  const { modelo, mapa } = useCiclo()
  const [nutri] = useSettings<NutriCfg>('nutricion')
  const [otros, setOtros] = useState<{ n: NutriDia | null; e: AnotacionesDia | null }>({ n: null, e: null })
  useEffect(() => {
    let alive = true
    setOtros({ n: null, e: null })
    Promise.all([getDaily<NutriDia>('nutricion', date), getDaily<AnotacionesDia>('ejercicio', date)]).then(([n, e]) => alive && setOtros({ n, e }), () => {})
    return () => { alive = false }
  }, [date])
  const dia = infoDia(modelo, mapa, date)?.dia
  const sue = oura?.noche?.total_min
  const h = nutri && otros.n ? diaH(nutri, otros.n, () => []) : null
  const entreno = (oura?.entrenos ?? []).reduce((n, x) => n + x.min, 0)
  const act = otros.e?.actividades?.filter((x) => x.que?.trim()).length ?? 0
  const datos: [string, string, string][] = [
    ['Día del ciclo', dia != null ? String(dia) : '—', 'Ciclo menstrual'],
    ['Sueño', sue != null ? `${Math.floor(sue / 60)} h ${String(Math.round(sue % 60)).padStart(2, '0')}` : '—', 'Oura'],
    ['Histamina', h?.tomas ? NOMBRE_COLOR[h.color] : '—', 'Nutrición'],
    ['Ejercicio', entreno ? `${Math.round(entreno)} min` : act ? `${act} ${act === 1 ? 'actividad' : 'actividades'}` : '—', entreno ? 'Oura' : 'Ejercicio'],
  ]
  return (
    <div className="card accent">
      <h3 className="sama-h">Esto se rellena solo</h3>
      <div className="grid2">{datos.map(([t, v, de]) => <div className="sama-dato" key={t}><span className="muted small">{t}</span><strong>{v}</strong><span className="muted small">{de}</span></div>)}</div>
    </div>
  )
}
