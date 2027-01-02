import { useEffect, useMemo, useState, Fragment } from 'react'
import { Link, useParams } from 'react-router-dom'
import { DateNav } from '../../components/DateNav'
import { Field, Plegable , diaVacio } from '../../components/ui'
import { addDays, fmtDate, nowHM, todayStr } from '../../lib/dates'
import { getDaily, listDaily, type Daily } from '../../store/repo'
import { useDaily } from '../../store/useDaily'
import { useSettings } from '../../store/useSettings'
import { infoDia } from '../ciclo/logica'
import { useCiclo } from '../ciclo/useCiclo'
import { EditarPauta, HidraCompacta } from '../hidratacion/Compacta'
import type { HidraCfg, HidraDia } from '../hidratacion/logica'
import { useHidra } from '../hidratacion/useHidra'
import type { SintDia } from '../sintomas/logica'
import { horaLevantarse } from '../sintomas/levantarse'
import {
  AGUA_ANTES_POR_DEFECTO, AGUA_DESPUES_POR_DEFECTO, AYUNO_MAX_POR_DEFECTO, CENA_MAX_POR_DEFECTO, GRACIA_MIN,
  aMin, aHora, aguaDe, protObjetivo, ayuno, duracion, hecha, horarios, menuDe, nivelDia, platosDe, semana, tomasDe,
  type NutriCfg, type NutriDia, type TomaDef, type TomaDia,
} from './logica'
import { Bascula, Tomas } from './Bascula'
import { Dictado } from './Dictado'
import { Energia } from './Energia'
import type { AlimDia, Tecla } from './bascula'
import { cantidadPara, FUENTE_POR_DEFECTO, FUENTES_PROTEINA } from './proteinas'
import { fmtKcal, kcalDia, kcalOtro, protDia, RANGO_POR_DEFECTO } from './kcal'
import { Reacciones } from '../sintomas/Reacciones'
import { Cuenta, Semaforo } from './Histamina'
import { Bloque, Duo } from '../../components/Ayuda'
import { diaH, NOMBRE_COLOR, type DiaH } from './histamina'
import { Reloj } from './Reloj'
import { Ico } from '../../components/Icono'

/** Al apuntar hoy, la hora de ahora solo se pone sola si cae a menos de este margen de la hora prevista: apuntar el
 *  desayuno por la noche no debe mover los relojes de ayuno. */
const MARGEN_HORA_MIN = 120

/** Toma que tocaría ahora: la última cuya hora prevista (menos una hora) ya ha pasado. */
const tomaDeAhora = (defs: TomaDef[], ahoraMin: number) => [...defs].reverse().find((t) => { const h = aMin(t.hora); return h != null && ahoraMin >= h - 60 })?.id ?? defs[0].id

/** Nutrición e hidratación (rehecha en la 0.42.0): arriba la hidratación; después los relojes, la proteína y la histamina
 *  del día; las cinco tomas con lo comido en dibujos y su semáforo; y la báscula para apuntarlo. Sin menú. */
export default function Nutricion() {
  const date = useParams().date ?? todayStr()
  const hoy = todayStr()
  const { value: d, set, state, rev, retry } = useDaily<NutriDia>('nutricion', date)
  const [cfg, saveCfg] = useSettings<NutriCfg>('nutricion')
  const hid = useHidra(date)
  const hidra = hid.value
  const { value: sint, set: setSint, state: estadoSint } = useDaily<SintDia>('sintomas', date)
  const [hidraCfg] = useSettings<HidraCfg>('hidratacion')
  const { modelo, mapa } = useCiclo()
  const c = cfg ?? {}
  const base = tomasDe(cfg)
  const conBatido = tomasDe(cfg, d).find((t) => t.id === 'batido')
  const defs = conBatido ? [conBatido, ...base] : base

  // La hora de ahora. Se refresca cada minuto.
  const [reloj, setReloj] = useState(nowHM())
  useEffect(() => { const t = window.setInterval(() => setReloj(nowHM()), 60000); return () => window.clearInterval(t) }, [])
  const ahoraMin = aMin(reloj) ?? 0

  // Toma en la que se apunta: la que tocaría ahora (otro día, el desayuno) hasta que se elige otra.
  const [elegida, setElegida] = useState<{ date: string; id: string } | null>(null)
  const activa = elegida?.date === date ? elegida.id : date === hoy ? tomaDeAhora(base, ahoraMin) : base[0].id
  const toma = defs.find((t) => t.id === activa) ?? base[0]
  const elegir = (id: string) => setElegida({ date, id })

  // Los días anteriores a la báscula se calculaban con el menú de ese día.
  const menu = useMemo(() => menuDe(c, infoDia(modelo, mapa, date), date), [c, modelo, mapa, date])

  // Ayer (para el ayuno nocturno) y la última semana.
  const [ayer, setAyer] = useState<NutriDia | null>(null)
  const [filas, setFilas] = useState<Daily<NutriDia>[]>([])
  useEffect(() => {
    let alive = true
    setAyer(null)
    getDaily<NutriDia>('nutricion', addDays(date, -1)).then((v) => alive && setAyer(v), () => {})
    return () => { alive = false }
  }, [date])
  useEffect(() => {
    let alive = true
    listDaily<NutriDia>('nutricion', addDays(date, -7), date).then((r) => alive && setFilas(r), () => {})
    return () => { alive = false }
  }, [date, rev])

  if (!cfg) return <div><h1>Nutrición e hidratación</h1><p className="muted">Cargando…</p></div>

  const kc = kcalDia(c, d, menu, date === hoy ? ahoraMin : null)
  const pr = protDia(c, d, menu)
  const hist = diaH(c, d, (t) => platosDe(c, menu, t.id))
  const cenaMax = c.cena_fin_max ?? CENA_MAX_POR_DEFECTO
  const ayunoMax = c.ayuno_max_h ?? AYUNO_MAX_POR_DEFECTO
  const estado = state === 'cargando' ? 'Cargando…' : state === 'guardando' ? 'Guardando…' : state === 'error' ? 'Sin guardar' : diaVacio(d) ? 'Sin anotar' : 'Guardado'

  const poner = (t: TomaDef, patch: TomaDia | ((x: TomaDia) => TomaDia)) => set((v) => {
    const x = v.tomas?.[t.id] ?? {}
    return { tomas: { ...(v.tomas ?? {}), [t.id]: { ...x, ...(typeof patch === 'function' ? patch(x) : patch) } } }
  })
  /** Hora que se pone sola al apuntar lo primero de una toma de hoy: en las principales, la de terminar. */
  const horaSola = (t: TomaDef, x: TomaDia): TomaDia => {
    const p = aMin(t.hora), a = aMin(nowHM())!
    if (date !== hoy || x.ini || x.fin || p == null || Math.abs(a - p) > MARGEN_HORA_MIN) return {}
    return t.principal ? { fin: nowHM() } : { ini: nowHM() }
  }
  const tocar = (k: Tecla) => poner(toma, (x) => {
    const alim = x.alim ?? []
    if (alim.some((a) => a.id === k.id)) return { alim: alim.filter((a) => a.id !== k.id) }
    return { alim: [...alim, { id: k.id }], ...(x.estado === 'no' ? { estado: null } : {}), ...horaSola(toma, x) }
  })

  /** Lo dicho en voz alta: quita lo que había puesto ese mismo dictado y pone lo de ahora, sin tocar lo marcado a mano. */
  const dictar = (antes: string[], ahora: AlimDia[]): string[] => {
    const aMano = new Set((d.tomas?.[toma.id]?.alim ?? []).map((a) => a.id).filter((id) => !antes.includes(id)))
    const nuevos = ahora.filter((a) => !aMano.has(a.id))
    if (antes.length || nuevos.length) {
      poner(toma, (x) => {
        const quedan = (x.alim ?? []).filter((a) => !antes.includes(a.id))
        return {
          alim: [...quedan, ...nuevos.filter((n) => !quedan.some((a) => a.id === n.id))],
          ...(nuevos.length ? { ...(x.estado === 'no' ? { estado: null } : {}), ...horaSola(toma, x) } : {}),
        }
      })
    }
    return nuevos.map((a) => a.id)
  }

  const porDia = new Map(filas.map((r) => [r.day, r.value]))
  porDia.set(date, d)

  return (
    <div className="nl">
      <h1>Nutrición e hidratación</h1>
      <DateNav date={date} base="/nutricion" sub={estado} />
      {state === 'error' && (
        <div className="notice small">No se ha podido guardar. Revisa la conexión. <button type="button" className="btn sm secondary" onClick={() => void retry()}>Reintentar</button></div>
      )}

      <HidraCompacta date={date} h={hid} />

      {date === hoy && <Reloj cfg={c} ayer={ayer} dia={d} levantar={horaLevantarse(sint, hidraCfg, hidra)} />}
      <Balance cfg={c} pr={pr} kc={kc} esHoy={date === hoy} hist={hist} />

      {/* Reacciones al comer (desde la 0.55.0, justo después de la histamina y antes de las tomas). Se guardan donde siempre, en el registro diario `sintomas`. */}
      <fieldset className="sint" disabled={estadoSint === 'cargando'}>
        <Reacciones d={sint} set={setSint} date={date} />
      </fieldset>

      <fieldset className="sint" disabled={state === 'cargando'}>
        <Tomas defs={defs} dia={d.tomas} hist={hist.porToma} activa={toma.id} elegir={elegir} poner={poner}>
          <Dictado key={date + toma.id} toma={toma.nombre} poner={dictar} escribir={(txt) => poner(toma, (x) => ({ otro: [x.otro?.trim(), txt].filter(Boolean).join(', '), ...(x.estado === 'no' ? { estado: null } : {}), ...horaSola(toma, x) }))} />
          <Detalle t={toma} x={d.tomas?.[toma.id]} cfg={c} hidra={hidra} esHoy={date === hoy} poner={(p) => poner(toma, p)} horaSola={(x) => horaSola(toma, x)} />
          <Energia key={'e' + date + toma.id} cfg={c} defs={defs} t={toma} x={d.tomas?.[toma.id]} poner={(p) => poner(toma, p)} />
        </Tomas>
        <Bascula defs={defs} toma={toma} alim={d.tomas?.[toma.id]?.alim ?? []} elegir={elegir} tocar={tocar} />
      </fieldset>

      <Plegable id="nutri-semana" title="Resumen de la semana">
        <div className="table-wrap">
          <table className="table nutri-sem">
            <thead><tr><th>Día</th><th>Tomas</th><th>Saltadas</th><th>Cena</th><th>Ayuno</th><th>Histamina</th></tr></thead>
            <tbody>
              {semana(date).map((dia) => {
                const v = porDia.get(dia)
                if (!v || !Object.keys(v.tomas ?? {}).length) return <tr key={dia}><td><Link to={`/nutricion/${dia}`}>{fmtDate(dia)}</Link></td><td className="muted" colSpan={5}>Sin registrar</td></tr>
                const hh = horarios(c, v, dia, hoy, ahoraMin)
                const aa = ayuno(c, porDia.get(addDays(dia, -1)) ?? null, v)
                return (
                  <tr key={dia}>
                    <td><Link to={`/nutricion/${dia}`}>{fmtDate(dia)}</Link></td>
                    <td><span className={'dot ' + nivelDia(hh, aa)} />{hh.hechas} de {hh.total}</td>
                    <td className="small">{hh.saltadas.length || '—'}</td>
                    <td className="small">{hh.cenaFin || hh.cenaIni ? <>{hh.cenaOk === false && <span className="dot amarillo" />}{hh.cenaIni ?? '—'}–{hh.cenaFin ?? '—'}</> : '—'}</td>
                    <td className="small">{aa.min != null ? <>{aa.ok ? '' : <span className="dot amarillo" />}{duracion(aa.min)}</> : '—'}</td>
                    {(() => { const hh2 = diaH(c, v, (t) => platosDe(c, menuDe(c, infoDia(modelo, mapa, dia), dia), t.id)); return <td className="small" title={hh2.conH.map((q) => q.que).join(', ')}><span className={'dot ' + hh2.color} />{hh2.conH.length || ''}</td> })()}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="muted small">Cena: hora a la que empezaste y a la que terminaste (máximo {cenaMax}). Ayuno: del final de la cena a la primera toma del día (máximo {ayunoMax} h). Histamina: color del día y cuántos alimentos ámbar o rojos hubo.</p>
      </Plegable>

      <Equivalencias cfg={c} pr={pr} guardar={saveCfg} />
      <Plegable id="nutri-pauta-hidra" title="Editar mi pauta de hidratación">
        <EditarPauta h={hid} />
      </Plegable>
      <Plegable id="nutri-ajustes" title="Mis horarios y reglas">
        <h3>Hora prevista de cada toma</h3>
        {base.map((t, i) => (
          <div className="row nutri-horario" key={t.id}>
            <span>{t.nombre}</span>
            <input type="time" aria-label={`Hora prevista de ${t.nombre}`} defaultValue={t.hora ?? ''} key={t.id + (t.hora ?? '')}
              onBlur={(e) => { if (e.target.value !== (t.hora ?? '')) void saveCfg({ tomas: base.map((x, k) => (k === i ? { ...x, hora: e.target.value } : x)) }) }} />
            <span className="muted small">hasta</span>
            <input type="time" aria-label={`Hora límite de ${t.nombre}`} defaultValue={t.hasta ?? ''} key={t.id + 'h' + (t.hasta ?? '')}
              onBlur={(e) => { if (e.target.value !== (t.hasta ?? '')) void saveCfg({ tomas: base.map((x, k) => (k === i ? { ...x, hasta: e.target.value } : x)) }) }} />
          </div>
        ))}
        <p className="muted small">Una toma sin registrar cuenta como pendiente {GRACIA_MIN} minutos después de su hora.</p>
        <div className="grid2">
          <Field label="Cena terminada como muy tarde"><input type="time" defaultValue={cenaMax} key={'c' + cenaMax} onBlur={(e) => { if (e.target.value && e.target.value !== cenaMax) void saveCfg({ cena_fin_max: e.target.value }) }} /></Field>
          <Field label="Kilocalorías al día (tu cifra)"><input type="number" inputMode="numeric" step="50" min={0} defaultValue={c.kcal_min ?? ''} key={'km' + c.kcal_min} onBlur={(e) => { const v = Number(e.target.value); if ((v > 0 ? v : null) !== (c.kcal_min ?? null)) void saveCfg({ kcal_min: v > 0 ? v : null }) }} /></Field>
          <Field label="Proteína: gramos por kilo"><input type="number" inputMode="decimal" step="0.1" min={0} defaultValue={c.proteina?.g_kg ?? ''} key={'pg' + c.proteina?.g_kg} onBlur={(e) => { const v = Number(e.target.value.replace(',', '.')); void saveCfg({ proteina: { ...(c.proteina ?? {}), g_kg: v > 0 ? v : null } }) }} /></Field>
          <Field label="Peso deseado (kg)"><input type="number" inputMode="decimal" step="0.5" min={0} defaultValue={c.proteina?.peso_kg ?? ''} key={'pk' + c.proteina?.peso_kg} onBlur={(e) => { const v = Number(e.target.value.replace(',', '.')); void saveCfg({ proteina: { ...(c.proteina ?? {}), peso_kg: v > 0 ? v : null } }) }} /></Field>
          <Field label="Ayuno nocturno máximo (horas)"><input type="number" inputMode="numeric" min={1} max={24} defaultValue={ayunoMax} key={'a' + ayunoMax} onBlur={(e) => { const v = Number(e.target.value); if (v > 0 && v !== ayunoMax) void saveCfg({ ayuno_max_h: v }) }} /></Field>
          <Field label="Sin agua antes de comer (min)"><input type="number" inputMode="numeric" min={0} defaultValue={c.agua_margen?.antes_min ?? AGUA_ANTES_POR_DEFECTO} key={'ma' + c.agua_margen?.antes_min} onBlur={(e) => void saveCfg({ agua_margen: { ...(c.agua_margen ?? {}), antes_min: Number(e.target.value) } })} /></Field>
          <Field label="Sin agua después de comer (min)"><input type="number" inputMode="numeric" min={0} defaultValue={c.agua_margen?.despues_min ?? AGUA_DESPUES_POR_DEFECTO} key={'md' + c.agua_margen?.despues_min} onBlur={(e) => void saveCfg({ agua_margen: { ...(c.agua_margen ?? {}), despues_min: Number(e.target.value) } })} /></Field>
        </div>
      </Plegable>
    </div>
  )
}

/** Kilocalorías del día frente a la referencia (cifra pautada o, sin ella, el menú del día). Solo como suelo. */
const fmtG = (n: number) => Math.round(n).toLocaleString('es-ES')
const coma = (n: number) => n.toLocaleString('es-ES', { maximumFractionDigits: 2 })

/** Lo que llevas del día, debajo de los relojes: proteína frente a la que pide el día (g/kg × peso deseado) y,
 *  debajo, las kilocalorías frente a la referencia. Las dos son un suelo que alcanzar, nunca un tope. */
function Balance({ cfg, pr, kc, esHoy, hist }: { cfg: NutriCfg; pr: ReturnType<typeof protDia>; kc: ReturnType<typeof kcalDia>; esHoy: boolean; hist: DiaH }) {
  const obj = protObjetivo(cfg)
  const pct = obj ? Math.min(1, pr.comida / obj) : 0
  const llega = obj != null && pr.comida >= obj
  // Sin menú del que repartir «lo previsto hasta ahora» (báscula), la referencia de hoy es la del día entero.
  const refK = kc.referencia == null ? null : esHoy ? kc.referenciaHasta || kc.referencia : kc.referencia
  const pctK = refK ? Math.min(1, kc.comido / refK) : 0
  return (
    <>
      <Duo lados={[
        { titulo: 'Proteína', nombre: 'la proteína', ayuda: obj
          ? <>Gramos de proteína estimados con raciones caseras, frente a tu meta: {coma(cfg.proteina!.g_kg!)} g por kilo de {coma(cfg.proteina!.peso_kg!)} kg. Es un suelo que alcanzar, no un tope.{pr.sinDato.length > 0 && <> Sin contar: {pr.sinDato.join(', ').toLowerCase()}.</>}</>
          : <>Pon tu meta de proteína (gramos por kilo y peso deseado) en «Mis horarios y reglas».</>, children: <>
          <div className="nl-anillo medio">
            <svg viewBox="0 0 200 200" role="img" aria-label={obj ? `${fmtG(pr.comida)} de ${obj} gramos de proteína` : `${fmtG(pr.comida)} gramos de proteína`}>
              <circle className="aro" cx="100" cy="100" r="84" />
              {obj != null && pct > 0 && <circle className="tramo t1" cx="100" cy="100" r="84" strokeDasharray={`${pct * 527.8} 527.8`} />}
            </svg>
            <div><strong>{fmtG(pr.comida)}</strong><span>{obj != null ? `de ${obj} g` : 'g'}</span></div>
          </div>
          <p className="nl-sub centro">{!obj ? 'Sin meta puesta' : llega ? '✓ Llegas a la del día' : <>Te faltan <strong>{fmtG(obj - pr.comida)} g</strong></>}</p>
        </> },
        { titulo: 'Histamina', nombre: 'la histamina', ayuda: "Cada alimento verde no suma, cada ámbar suma 1 y cada rojo suma 3. Cada toma: verde sin puntos, ámbar con 1 y rojo con 2 o más. El día sale en rojo desde 5 puntos y en ámbar con 3 o 4, o con alguna toma en rojo. Cuenta alimentos, no miligramos: la histamina real depende de lo fresco que esté cada uno. Sirve para buscar un patrón con tus síntomas, no para quitar alimentos.", children: <>
          <div className="nl-hist">
            <Semaforo color={hist.tomas ? hist.color : null} de="día entero" />
            <strong className="nl-dato">{hist.tomas ? NOMBRE_COLOR[hist.color] : '—'}</strong>
            {hist.tomas === 0 ? <span className="nl-sub">Se calcula sola al anotar lo que comes</span> : <Cuenta l={hist.luces} />}
          </div>
        </> },
      ]} />
      {hist.tomas > 0 && hist.conH.length > 0 && <p className="nl-sub">Histamina, suman: {hist.conH.map((q) => `${q.que} (${q.toma.toLowerCase()})`).join(', ')}.</p>}

      {cfg.kcal_min != null && kc.referencia != null && (
        <Bloque titulo={esHoy ? 'Energía de hoy' : 'Energía'}>
          <div className="nl-kcal"><strong className="nl-dato">{fmtKcal(kc.comido)}</strong>{refK ? <span className="nl-sub">de {fmtKcal(refK)}</span> : null}</div>
          {refK ? <div className="barra"><i className={kc.comido >= refK * (RANGO_POR_DEFECTO / 100) ? 'verde' : 'amarillo'} style={{ width: Math.round(pctK * 100) + '%' }} /></div> : null}
          <p className="nl-sub">{kc.comido >= kc.referencia ? '✓ Llegas a la del día' : <>Te faltan <strong>{fmtKcal(kc.referencia - kc.comido)} kcal</strong> para las {fmtKcal(kc.referencia)} del día</>}</p>
          {/* 0.68.0: el detalle solo cuando añade algo a la línea de arriba. */}
          {(kc.sinDato.length > 0 || kc.enParte.length > 0 || (esHoy && !!kc.referenciaHasta)) && <Kcal kc={kc} esHoy={esHoy} />}
        </Bloque>
      )}
    </>
  )
}

/** Calculadora de equivalencias de proteína: cuánto alimento hace falta para la meta y para lo que falta hoy,
 *  en el tipo de proteína elegido y en todos. Va abajo, antes de «Mis horarios y reglas». */
function Equivalencias({ cfg, pr, guardar }: { cfg: NutriCfg; pr: ReturnType<typeof protDia>; guardar: (p: Partial<NutriCfg>) => Promise<void> }) {
  const obj = protObjetivo(cfg)
  if (!obj) return null
  const fuente = FUENTES_PROTEINA.find((f) => f.id === cfg.proteina?.fuente) ?? FUENTES_PROTEINA.find((f) => f.id === FUENTE_POR_DEFECTO)!
  const falta = Math.max(0, obj - pr.comida)
  return (
    <Plegable id="equivalencias-proteina" title="Equivalencias de proteína">
      <div className="row between small nutri-equiv">
        <label className="muted">En
          <select id="prot-fuente" aria-label="Tipo de proteína para la equivalencia" value={fuente.id} onChange={(e) => void guardar({ proteina: { ...(cfg.proteina ?? {}), fuente: e.target.value } })}>
            {FUENTES_PROTEINA.map((f) => <option key={f.id} value={f.id}>{f.nombre}</option>)}
          </select>
        </label>
        <span>llevas ≈ <strong>{cantidadPara(fuente, pr.comida)}</strong> de {cantidadPara(fuente, obj)}</span>
      </div>
      <p className="muted small">Cuánto alimento hace falta, en crudo, para tu meta del día y para lo que te falta hoy. Valores medios de tablas de composición.</p>
      <div className="table-wrap">
        <table className="table equiv-tabla">
          <thead><tr><th>Alimento</th><th>Prot./100 g</th><th>Meta {obj} g</th><th>Falta {fmtG(falta)} g</th></tr></thead>
          <tbody>
            {(['Carnes', 'Pescados y mariscos', 'Huevos y lácteos', 'Vegetales', 'Suplementos'] as const).map((gr) => (
              <Fragment key={gr}>
                <tr className="equiv-grupo"><th colSpan={4}>{gr}</th></tr>
                {FUENTES_PROTEINA.filter((f) => f.grupo === gr).map((f) => (
                  <tr key={f.id} className={f.id === fuente.id ? 'sel' : ''}>
                    <td>{f.nombre}</td>
                    <td>{coma(f.por100)} g</td>
                    <td>{cantidadPara(f, obj)}</td>
                    <td>{falta > 0 ? cantidadPara(f, falta) : '—'}</td>
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </Plegable>
  )
}

function Kcal({ kc, esHoy }: { kc: ReturnType<typeof kcalDia>; esHoy: boolean }) {
  if (kc.referencia == null) return null
  const ref = esHoy ? kc.referenciaHasta : kc.referencia
  const de = kc.deMenu ? 'del menú' : 'pautadas'
  const ok = ref != null && ref > 0 && kc.comido >= ref * (RANGO_POR_DEFECTO / 100)
  return (
    <div className="small nutri-kcal">
      <span className={'dot ' + (ref == null || ref === 0 ? '' : ok ? 'verde' : 'amarillo')} />
      Unas <strong>{fmtKcal(kc.comido)} kcal</strong>
      {esHoy && ref != null && ref > 0 ? <> de {fmtKcal(ref)} previstas hasta ahora</> : <> de {fmtKcal(kc.referencia)} {de}</>}
      {esHoy && <span className="muted"> · día entero: {fmtKcal(kc.referencia)} {de}</span>}
      {kc.sinDato.length > 0 && <span className="muted"> · sin contar: {kc.sinDato.join(', ').toLowerCase()}</span>}
      {kc.enParte.length > 0 && <span className="muted"> · en parte: {kc.enParte.join(', ').toLowerCase()}</span>}
    </div>
  )
}

/** Lo demás de la toma elegida: horas, lo que no está en la báscula y la franja sin agua. */
function Detalle({ t, x, cfg, hidra, esHoy, poner, horaSola }: { t: TomaDef; x?: TomaDia; cfg: NutriCfg; hidra: HidraDia | null; esHoy: boolean; poner: (p: TomaDia) => void; horaSola: (x: TomaDia) => TomaDia }) {
  const agua = t.principal && hecha(x) ? aguaDe(cfg, x, hidra) : null
  const marcas = x?.hist ?? []
  const algo = !!x?.alim?.length || !!x?.otro?.trim()
  const raro = x?.otro?.trim() ? kcalOtro(t, { otro: x.otro }).sinReconocer : []
  if (x?.estado === 'no') return <div className="toma-detalle"><button type="button" className="linkbtn small" onClick={() => poner({ estado: null })}>Deshacer «No he tomado nada»</button></div>
  return (
    <div className="toma-detalle">
      <div className="nutri-horas">
        <Hora label={t.principal ? 'Empiezo' : 'Hora'} nombre={t.nombre} value={x?.ini} esHoy={esHoy} onChange={(v) => poner({ ini: v, ...(t.principal ? finAuto(x, v) : {}) })} />
        {t.principal && <Hora label="Termino" nombre={t.nombre} value={x?.fin} esHoy={esHoy} onChange={(v) => poner({ fin: v })} />}
      </div>
      <input type="text" aria-label={`Algo que no está en la báscula, en ${t.nombre}`} placeholder="Algo que no está en la báscula" value={x?.otro ?? ''}
        onChange={(e) => poner({ otro: e.target.value || null, ...(e.target.value ? horaSola(x ?? {}) : {}) })} />
      {raro.length > 0 && <div className="muted small">No reconozco {raro.map((w) => `«${w}»`).join(', ')}: queda apuntado, pero no suma proteína.</div>}
      <div className="row">
        {/* «Descongelado en la nevera» se quitó de pantalla en la 0.66.0; lo ya marcado sigue contando. */}
        {!algo && !x?.estado && <button type="button" className="linkbtn small" onClick={() => poner({ estado: 'no', ini: null, fin: null })}>No he tomado nada</button>}
      </div>
      {agua && (
        <div className="small nutri-agua">
          <span className={'dot ' + (agua.dentro.length ? 'amarillo' : 'verde')} />
          {agua.dentro.length
            ? <>Agua pegada a esta comida ({agua.dentro.join(', ')}). Franja sin agua: de {agua.desde} a {agua.hasta}.</>
            : <>Sin agua de {agua.desde} a {agua.hasta}.</>}
        </div>
      )}
    </div>
  )
}

/** Minutos que se suman al inicio de una toma principal para proponer su final. */
const DURACION_TOMA_MIN = 30
const masMedia = (h: string | null | undefined) => { const m = aMin(h); return m == null ? null : aHora((m + DURACION_TOMA_MIN) % 1440) }
/** Al poner la hora de inicio, el final se pone solo media hora después, si estaba vacío o seguía siendo el
 *  que se propuso para el inicio anterior. Un final escrito a mano no se toca. */
function finAuto(x: TomaDia | undefined, ini: string | null): Partial<TomaDia> {
  if (!ini) return {}
  if (x?.fin && x.fin !== masMedia(x.ini)) return {}
  return { fin: masMedia(ini) }
}

function Hora({ label, nombre, value, esHoy, onChange }: { label: string; nombre: string; value?: string | null; esHoy: boolean; onChange: (v: string | null) => void }) {
  return (
    <label className="nutri-hora">
      <span className="muted small">{label}</span>
      <input type="time" aria-label={`${label}: ${nombre}`} value={value ?? ''} onChange={(e) => onChange(e.target.value || null)} />
      {esHoy && !value && <button type="button" className="btn sm secondary" onClick={() => onChange(nowHM())}>Ahora</button>}
    </label>
  )
}
