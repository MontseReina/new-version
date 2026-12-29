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
import { cuboDesdeSignos, type SintDia } from '../sintomas/logica'
import { useGrupos } from '../sintomas/useGrupos'
import { mediaSemana, SENALES, sintomasDe, totalCubo, uno, type Dias, type SamaCfg, type SamaDia } from './logica'
import { Patron } from './Patron'
import { Semana } from './Semana'
import { Ico } from '../../components/Icono'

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
  const [sint, setSint] = useState<SintDia>({})
  const { todos } = useGrupos()
  // Un día ya puntuado enseña los síntomas con los que se puntuó.
  const sintomas = d.cubo?.length === 3 ? d.cubo.map((p) => p.n) : sintomasDe(cfg)
  const valor = (n: string) => d.cubo?.find((p) => p.n === n)?.v ?? null
  // Lo que ya está anotado en Signos y síntomas (0.52.0): el cubo lo propone y se guarda con un toque, sin puntuar dos veces.
  const leido = cuboDesdeSignos(sint, todos, sintomas)
  const propuesto = (n: string) => { const x = leido.find((p) => p.n === n); return x?.enlazado ? x.v : null }
  const poner = (n: string, v: number) => set((a) => {
    const antes = a.cubo ?? []
    return { cubo: sintomas.flatMap((s) => { const x = s === n ? Math.max(0, Math.min(10, v)) : antes.find((p) => p.n === s)?.v ?? propuesto(s); return x == null ? [] : [{ n: s, v: x }] }) }
  })
  const total = totalCubo(d)
  const sinGuardar = total == null && leido.some((p) => p.enlazado)
  const completo = leido.every((p) => (valor(p.n) ?? (p.enlazado ? p.v : null)) != null)
  const totalLeido = completo ? leido.reduce((n, p) => n + (valor(p.n) ?? p.v ?? 0), 0) : null
  const guardarLeido = () => set({ cubo: leido.map((p) => ({ n: p.n, v: valor(p.n) ?? p.v ?? 0 })) })
  const oura = useOuraDia(date)
  const est = oura?.estres
  const hayEstres = !!est && (est.resumen != null || est.alto_min != null || est.recuperacion_min != null)
  const faltan = sintomas.filter((s) => valor(s) == null).length

  const [antes, setAntes] = useState<{ n: number; media: number | null } | null>(null)
  const [deSignos, setDeSignos] = useState<string[]>([])
  useEffect(() => {
    let alive = true
    const lunes = addDays(weekStart(date), -7)
    setAntes(null); setDeSignos([]); setSint({})
    listDaily<SamaDia>('sama', lunes, addDays(lunes, 6)).then((r) => alive && setAntes(mediaSemana(Object.fromEntries(r.map((x) => [x.day, x.value])) as Dias, lunes)), () => {})
    getDaily<SintDia>('sintomas', date).then((v) => { if (alive) { setDeSignos(Object.values(v?.sel ?? {}).flat()); setSint(v ?? {}) } }, () => {})
    return () => { alive = false }
  }, [date])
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
          <h3><Ico n="amanecer" /> Al despertar</h3>
          <div className="row between">
            <span>¿Descansada?</span>
            <div className="seg sama-sino" role="group" aria-label="¿Me he despertado descansada?">
              {([[true, 'Sí'], [false, 'No']] as const).map(([v, l]) => <button type="button" key={l} className={d.descansada === v ? 'on' : ''} aria-pressed={d.descansada === v} onClick={() => set({ descansada: d.descansada === v ? null : v })}>{l}</button>)}
            </div>
          </div>
        </div>

        <div className="card sint-grupo">
          <h3><Ico n="sama" /> Cómo está mi cubo esta noche</h3>
          <div className="sama-total">
            <Dibujo total={total ?? totalLeido} />
            <div>
              <div><strong className="sama-num">{total ?? totalLeido ?? '—'}</strong> <span className="muted">/ 30{total == null && totalLeido != null ? ' · sin guardar' : ''}</span></div>
              <div className="muted small">{faltan > 0 && faltan < 3 ? `Falta${faltan > 1 ? 'n' : ''} ${faltan} por puntuar. ` : ''}{antes?.media != null ? <>Media de la semana anterior: <strong>{uno(antes.media)}</strong></> : 'Semana anterior sin puntuar'}</div>
            </div>
          </div>
          {sinGuardar && (
            <div className="sama-auto" style={{ marginBottom: '.6rem' }}>
              <strong>Leído de Signos y síntomas</strong>
              <span className="muted small">{leido.filter((p) => p.enlazado).map((p) => `${p.n}: ${valor(p.n) ?? (p.v == null ? 'falta su intensidad' : p.v)}`).join(' · ')}. Lo que no está marcado allí cuenta 0. Puedes cambiarlo abajo antes de guardar.</span>
              <button type="button" className="btn block" style={{ marginTop: '.5rem' }} disabled={!completo} onClick={guardarLeido}>Guardar el cubo de esta noche</button>
              {!completo && <span className="muted small" style={{ display: 'block' }}>Falta una intensidad: ponla en <Link to={'/signos/' + date}>Signos y síntomas</Link> o con la barra de abajo.</span>}
            </div>
          )}
          {sintomas.map((s) => {
            const v = valor(s) ?? propuesto(s)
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
        </div>

        <div className="card sint-grupo">
          <h3><Ico n="nota" /> Mi día</h3>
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
      <Section title="Cambiar mis tres síntomas">
        <Sintomas key={sintomasDe(cfg).join('|')} actuales={sintomasDe(cfg)} guardar={(s) => saveCfg({ sintomas: s })} />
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
      <p className="muted small">Mejor siempre los mismos: así las semanas se pueden comparar. Los días ya puntuados no cambian.</p>
      {s.map((x, i) => <label className="field" key={i}><span>Síntoma {i + 1}</span><input type="text" value={x} onChange={(e) => setS(s.map((y, k) => (k === i ? e.target.value : y)))} /></label>)}
      <button type="button" className="btn sm" disabled={!vale} onClick={() => void guardar(limpios).then(() => setMsg('Guardado'), () => setMsg('No se ha podido guardar. Revisa la conexión.'))}>Guardar</button>
      {msg && <span className="muted small"> {msg}</span>}
    </>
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
