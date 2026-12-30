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
import { Semana } from './Semana'
import { Icono } from '../../components/Icono'
import { Bloque } from '../../components/Ayuda'

type Hoja = 'cubo' | 'semana' | 'patron'
const HOJAS: [Hoja, string][] = [['cubo', 'Cubo'], ['semana', 'Semana']]
/** Se recuerda mientras la app está abierta, para no volver a Cubo al cambiar de día. */
let ultima: Hoja = 'cubo'

/** SAMA (desde la 0.50.0): Cubo (cada noche), Semana (cada domingo) y Patrón. Los episodios se anotan en Disautonomía. */
export default function Sama() {
  const date = useParams().date ?? todayStr()
  const [hoja, setHoja] = useState<Hoja>(ultima)
  return (
    <div className="nl">
      <h1>SAMA</h1>
      <nav className="nl-hojas" role="tablist" aria-label="Hojas de SAMA">
        {HOJAS.map(([k, l]) => <button type="button" role="tab" key={k} aria-selected={hoja === k} className={hoja === k ? 'on' : ''} onClick={() => { ultima = k; setHoja(k) }}>{l}</button>)}
      </nav>
      {hoja === 'semana' ? <Semana date={date} /> : <Cubo date={date} />}
    </div>
  )
}

const LARGO = 2 * Math.PI * 84
/** Anillo del cubo (0.57.0): un tramo por síntoma, con su color; el hueco es lo que falta hasta 30. */
function Anillo({ partes, total, pendiente }: { partes: number[]; total: number | null; pendiente: boolean }) {
  let desde = 0
  return (
    <div className="nl-anillo">
      <svg viewBox="0 0 200 200" role="img" aria-label={total == null ? 'Cubo sin puntuar' : `Cubo: ${total} de 30`}>
        <circle className="aro" cx="100" cy="100" r="84" />
        {partes.map((v, i) => {
          const largo = (v / 30) * LARGO
          const c = <circle key={i} className={'tramo t' + (i + 1)} cx="100" cy="100" r="84" strokeDasharray={`${Math.max(0, largo - (v ? 3 : 0))} ${LARGO}`} strokeDashoffset={-desde} />
          desde += largo
          return c
        })}
      </svg>
      <div><strong>{total ?? '—'}</strong><span>de 30{pendiente ? ' · sin guardar' : ''}</span></div>
    </div>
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
      <button type="button" className="nl-episodio" onClick={() => { abrirEnEpisodio(); nav('/disautonomia') }}>Tengo un episodio ahora ›</button>
      <fieldset className="sint nl-campos" disabled={state === 'cargando' || !cfg}>
        <Bloque titulo="¿Has descansado?" ayuda="Cómo te has levantado esta mañana, sin pensarlo mucho. Sirve para cruzar el descanso con el cubo de la noche.">
          <div className="nl-sino" role="group" aria-label="¿Me he despertado descansada?">
            {([[true, 'Sí', 'sol'], [false, 'No', 'luna']] as const).map(([v, l, ico]) => <button type="button" key={l} className={d.descansada === v ? 'on' : ''} aria-pressed={d.descansada === v} onClick={() => set({ descansada: d.descansada === v ? null : v })}><Icono n={ico} /><span>{d.descansada === v ? '✓ ' : ''}{l}</span></button>)}
          </div>
        </Bloque>

        <Bloque titulo="Tu cubo" ayuda="Tres síntomas, de 0 (nada) a 10 (lo peor). La suma es el cubo de esta noche, sobre 30. Lo marcado en Signos y síntomas llega ya puesto, y se guarda cuando tú lo confirmas.">
          <Anillo partes={sintomas.map((s) => valor(s) ?? propuesto(s) ?? 0)} total={total ?? totalLeido} pendiente={total == null && totalLeido != null} />
          <p className="nl-sub centro">{faltan > 0 && faltan < 3 ? `Falta${faltan > 1 ? 'n' : ''} ${faltan} por puntuar. ` : ''}{antes?.media != null ? <>Media de la semana anterior: <strong>{uno(antes.media)}</strong></> : 'Semana anterior sin puntuar'}</p>
          {sintomas.map((s, i) => {
            const v = valor(s) ?? propuesto(s)
            const deSignos = valor(s) == null && propuesto(s) != null
            return (
              <div className={'nl-sintoma t' + (i + 1)} key={s}>
                <div className="nl-sintoma-cab"><span><i />{s}{deSignos && <small> · de Signos y síntomas</small>}</span><strong>{v ?? '—'}</strong></div>
                <div className="nl-puntos">
                  <div aria-hidden="true">{Array.from({ length: 11 }, (_, k) => <i key={k} className={v != null && k <= v ? (k === 0 && v > 0 ? 'cero' : 'on') : ''} />)}</div>
                  <input type="range" min={0} max={10} step={1} aria-label={s} aria-valuetext={v == null ? 'Sin puntuar' : String(v)} value={v ?? 0}
                    onChange={(e) => poner(s, Number(e.target.value))} onClick={(e) => { if (valor(s) == null) poner(s, Number(e.currentTarget.value)) }} />
                </div>
              </div>
            )
          })}
          <p className="nl-sub">Toca o arrastra sobre los puntos: el primero es 0 (nada) y el último, 10 (lo peor).</p>
          {sinGuardar && <>
            <button type="button" className="nl-boton" disabled={!completo} onClick={guardarLeido}>Guardar la noche</button>
            {!completo && <p className="nl-sub">Falta una intensidad: ponla en <Link to={'/signos/' + date}>Signos y síntomas</Link> o en los puntos de arriba.</p>}
          </>}
        </Bloque>

        <Bloque titulo="Mi día" ayuda="El estrés de Oura es lo que mide el anillo; el tuyo, lo que has sentido, de 1 (nada) a 5 (muchísimo). Los dos se guardan: uno no sustituye al otro. Las señales con casilla en Signos y síntomas se leen de allí.">
          <div className="nl-par">
            <div>
              <span className="nl-rotulo">Estrés según Oura</span>
              {hayEstres ? <>
                <strong className="nl-dato">{est?.resumen ? RESUMEN_ESTRES[est.resumen] ?? 'Sin resumen' : 'Sin resumen'}</strong>
                <span className="nl-sub">{[est?.alto_min != null && `${horas(est.alto_min)} en estrés alto`, est?.recuperacion_min != null && `${horas(est.recuperacion_min)} de recuperación`].filter(Boolean).join(' · ')}</span>
              </> : <span className="nl-sub">Oura todavía no lo tiene.</span>}
            </div>
            <div className="nl-sentido">
              <span className="nl-rotulo">Cómo lo he sentido yo</span>
              <button type="button" className={d.estres ? 'on' : ''} aria-label={`Estrés que he sentido: ${d.estres ?? 'sin marcar'}. Toca para subir, de 1 a 5`} onClick={() => set({ estres: !d.estres ? 1 : d.estres >= 5 ? null : d.estres + 1 })}>{d.estres ?? '–'}</button>
              <span className="nl-sub">toca para subir · de 1 a 5</span>
            </div>
          </div>
          <span className="nl-rotulo">Señales de hoy</span>
          <span className="nl-sub">Opciones para tocar si hoy ha pasado. Lo marcado queda oscuro y con ✓.</span>
          <div className="nl-chips">
            {SENALES.map((o) => {
              const leida = leidas.includes(o)
              if (o.en.length) return leida ? <span key={o.id} className="on">✓ {o.t}</span> : null
              const on = !!d.senales?.includes(o.id)
              return <button type="button" key={o.id} className={on ? 'on' : ''} aria-pressed={on}
                onClick={() => set((a) => ({ senales: a.senales?.includes(o.id) ? a.senales.filter((x) => x !== o.id) : [...(a.senales ?? []), o.id] }))}>{on ? '✓ ' : ''}{o.t}</button>
            })}
          </div>
          <p className="nl-sub">El resto se marca en <Link to={'/signos/' + date}>Signos y síntomas</Link> y aparece aquí.</p>
          <label className="nl-campo"><span className="nl-rotulo">¿Algo nuevo hoy?</span>
            <input type="text" placeholder="Alimento, producto, lugar o dosis" value={d.nuevo ?? ''} onChange={(e) => set({ nuevo: e.target.value || null })} /></label>
          {/* «Una línea» se retiró en la 0.52.0: solo se enseña en los días que ya la tienen escrita. */}
          {!!d.linea && <label className="nl-campo"><span className="nl-rotulo">Una línea</span>
            <input type="text" value={d.linea ?? ''} onChange={(e) => set({ linea: e.target.value || null })} /></label>}
        </Bloque>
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
  const datos: [string, string, string, string][] = [
    ['Día del ciclo', dia != null ? String(dia) : '—', 'Ciclo menstrual', 'calendario'],
    ['Sueño', sue != null ? `${Math.floor(sue / 60)} h ${String(Math.round(sue % 60)).padStart(2, '0')}` : '—', 'Oura', 'luna'],
    ['Histamina', h?.tomas ? NOMBRE_COLOR[h.color] : '—', 'Nutrición', 'plato'],
    ['Ejercicio', entreno ? `${Math.round(entreno)} min` : act ? `${act} ${act === 1 ? 'actividad' : 'actividades'}` : '—', entreno ? 'Oura' : 'Ejercicio', 'ejercicio'],
  ]
  return (
    <Bloque titulo="Se rellena solo" ayuda="Vienen de Ciclo menstrual, Oura, Nutrición y Ejercicio. Aquí solo se leen, para verlos junto al cubo.">
      <div className="nl-solo">{datos.map(([t, v, de, ico]) => <div key={t}><Icono n={ico} /><strong>{v}</strong><span>{t}</span><small>{de}</small></div>)}</div>
    </Bloque>
  )
}
