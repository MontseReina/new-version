import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { DateNav } from '../../components/DateNav'
import { Empty, Field, Plegable, Section, TriButton, type TriState , diaVacio } from '../../components/ui'
import { addDays, fmtDate, todayStr } from '../../lib/dates'
import { useDaily } from '../../store/useDaily'
import { useSettings } from '../../store/useSettings'
import { ALTERNOS_AL_EMPEZAR, AVISO_DIAS, DIAS, MOMENTOS, VIAS, avisosDe, cambiosDe, clave, conCambio, delDia, descansan, diasTxt, diasDesde, empezar, enDias, enEspera, enFecha, esAgendado, fechasTxt, futuros, momentosTxt, mismaPauta, momentosDe, periodicos, planTxt, proximaDe, terapia, terminan, tomasDe, ultimoDia, vuelve, type Producto, type SuplCfg, type SuplDia, type Toma } from './logica'
import { useUltimas } from './useUltimas'

const nuevoId = () => Math.random().toString(36).slice(2, 10)

/** Suplementos, como la Medicación de Huma: una fila por producto y una columna por momento.
 *  Un toque ✓ tomado · dos ✗ no tomado · tres NP no precisa. */
export default function Suplementos() {
  const date = useParams().date ?? todayStr()
  const { value: d, set, state, rev, retry } = useDaily<SuplDia>('suplementos', date)
  const [cfg, saveCfg] = useSettings<SuplCfg>('suplementos')
  const lista = cfg?.lista ?? []
  const tomas = d.tomas ?? {}
  /** Con lo que se da por hecho; `tomas` es solo lo marcado a mano. */
  const vistas = tomasDe(lista, d, date)
  const espera = enEspera(lista)
  const acaban = terminan(lista, date)
  const hoy = delDia(lista, date)
  const libres = descansan(lista, date)
  const per = periodicos(lista, date)
  const ter = terapia(lista, date)
  const fut = futuros(lista, date)
  const cambios = cambiosDe(lista, date)
  const porHecho = hoy.some((p) => p.auto && date >= p.auto)
  const resaltar = new Map(cambios.filter((x) => x.tipo !== 'termina').map((x) => [x.p.id, x.tipo === 'empieza' ? 'Empieza hoy' : 'Cambia hoy']))
  const [editando, setEditando] = useState<Producto | 'nuevo' | null>(null)
  const [nota, setNota] = useState(false)
  const [retirando, setRetirando] = useState<string | null>(null)
  const [empezando, setEmpezando] = useState<string | null>(null)

  const marcar = (k: string, v: TriState) => {
    const t = { ...tomas }
    if (v) t[k] = v as Toma
    else delete t[k]
    set({ tomas: t })
  }
  const ponerEspera = (p: Producto) => {
    void saveCfg({ lista: lista.map((x) => (x.id === p.id ? { ...x, retirado: date, espera: 'En espera' } : x)) })
    setRetirando(null)
  }
  const empezarHoy = (p: Producto) => void saveCfg({ lista: lista.map((x) => (x.id === p.id ? empezar(x, todayStr()) : x)) })
  const columnas = [...MOMENTOS.filter(([k]) => hoy.some((p) => p.momentos?.includes(k))), ...(hoy.some((p) => !p.momentos?.length) ? ([['demanda', 'A demanda']] as const) : [])]
  const marcarColumna = (m: string) => {
    const t = { ...tomas }
    hoy.filter((p) => momentosDe(p).includes(m)).forEach((p) => { if (!t[clave(p, m)] && !p.si_precisa) t[clave(p, m)] = 'si' })
    set({ tomas: t })
  }

  /** `desde`: fecha desde la que vale un cambio de momentos, días o dosis (vacía = todos los días). */
  const guardarProducto = (p: Producto, desde?: string) => {
    const antes = lista.find((x) => x.id === p.id)
    const nuevo = antes && !p.espera && !esAgendado(p) && !p.cada_dias ? (mismaPauta(antes, p) ? { ...p, ...(antes.historial ? { historial: antes.historial } : {}) } : conCambio(antes, p, desde)) : p
    void saveCfg({ lista: antes ? lista.map((x) => (x.id === p.id ? nuevo : x)) : [...lista, nuevo] })
    setEditando(null)
  }
  const ponerFechas = (p: Producto, fechas: string[]) =>
    void saveCfg({ lista: lista.map((x) => (x.id === p.id ? { ...x, fechas: [...new Set(fechas)].sort() } : x)) })
  const [fechaNueva, setFechaNueva] = useState<{ [id: string]: string }>({})
  const retirar = (p: Producto) => {
    void saveCfg({ lista: lista.map((x) => (x.id === p.id ? { ...x, retirado: date } : x)) })
    setRetirando(null)
  }

  // Últimas veces de lo que no es diario (se mira hasta 90 días atrás).
  const { historia, ultimas, listo } = useUltimas(lista, d, date, rev)
  const estadoPeriodico = (p: Producto) => {
    const u = ultimas[p.id] ?? null
    const dias = diasDesde(date, u)
    const empezado = !p.inicio || p.inicio <= date
    return { u, dias, toca: empezado && (dias == null || dias >= (p.cada_dias ?? 0)) }
  }
  const pendientes = listo ? per.filter((p) => estadoPeriodico(p).toca && !tomas[p.id]) : []
  /** Terapia endovenosa: la próxima, la última hecha y las fechas pasadas que quedaron sin marcar. */
  const estadoTerapia = (p: Producto) => {
    const marcado = (dia: string) => (dia === date ? tomas[p.id] : historia.find((r) => r.day === dia)?.value.tomas?.[p.id])
    const ultima = ultimas[p.id] ?? null
    const sinMarcar = (p.fechas ?? []).filter((f) => f < date && f >= addDays(date, -90) && !marcado(f))
    return { prox: proximaDe(p, date, ultima ?? undefined), ultima, sinMarcar }
  }
  const cuando = (f: string) => enDias(diasDesde(f, date) ?? 0)
  const avisos = listo ? avisosDe(lista, d, date, ultimas) : []

  const esHoy = date === todayStr()
  const estado = state === 'cargando' ? 'Cargando…' : state === 'guardando' ? 'Guardando…' : state === 'error' ? 'Sin guardar' : diaVacio(d) ? 'Sin anotar' : 'Guardado'
  const retirarLink = (p: Producto) =>
    retirando === p.id ? (
      <span className="small">¿Retirar de la pauta? <button type="button" className="linkbtn" onClick={() => retirar(p)}>Sí, retirar</button> · <button type="button" className="linkbtn" onClick={() => ponerEspera(p)}>Dejar en espera</button> · <button type="button" className="linkbtn" onClick={() => setRetirando(null)}>No</button></span>
    ) : (
      <span className="small"><button type="button" className="linkbtn" onClick={() => setEditando(original(p))}>Modificar</button> · <button type="button" className="linkbtn" onClick={() => setRetirando(p.id)}>Retirar</button></span>
    )
  /** El producto tal como está hoy en la lista (la tabla puede enseñar la pauta de un día pasado). */
  const original = (p: Producto) => lista.find((x) => x.id === p.id) ?? p
  const detalle = (p: Producto) => [p.dosis, !p.espera && p.alternos ? diasTxt(p) : '', p.marca, p.via].filter(Boolean).join(' · ')

  return (
    <div>
      <div className="row between">
        <h1>Suplementos</h1>
        <button type="button" className="btn" onClick={() => setEditando('nuevo')}>+ Producto</button>
      </div>
      <DateNav date={date} base="/suplementos" sub={estado} />
      {state === 'error' && (
        <div className="notice small">No se ha podido guardar. Revisa la conexión. <button type="button" className="btn sm secondary" onClick={() => void retry()}>Reintentar</button></div>
      )}
      {editando && <Formulario key={editando === 'nuevo' ? 'nuevo' : editando.id} producto={editando === 'nuevo' ? null : editando} guardar={guardarProducto} cancelar={() => setEditando(null)} />}
      {avisos.map(({ p, faltan }) => (
        <div className="notice" key={p.id}><strong>{faltan === 0 ? (esHoy ? 'Hoy toca' : 'Este día tocaba') : faltan === 1 ? 'Mañana toca' : `En ${faltan} días toca`}: {p.nombre}.</strong> {faltan > 0 && `Es el ${fmtDate(addDays(date, faltan))}. `}{p.nota}</div>
      ))}
      {acaban.map(({ p, faltan }) => (
        <div className="notice" key={p.id}><strong>{faltan === 0 ? 'Último día' : faltan === 1 ? 'Mañana es el último día' : `Quedan ${faltan} días`}: {p.nombre}.</strong> Después deja de salir en tus tomas.</div>
      ))}
      {pendientes.map((p) => {
        const e = estadoPeriodico(p)
        return <div className="notice" key={p.id}><strong>Toca: {p.nombre}.</strong> {e.u ? `La última fue hace ${e.dias} días.` : 'Aún no hay ninguna registrada.'} {p.nota}</div>
      })}

      {cfg && hoy.length + libres.length + fut.length + per.length + ter.length + espera.length === 0 && (
        <div className="card"><Empty>Aún no hay suplementos. Añade el primero con «+ Producto».</Empty></div>
      )}

      {ter.length > 0 && (
        <Plegable id="supl-terapia" title="Terapia endovenosa">
          <p className="muted small">Lo que se administra en días concretos o cada cierto número de días. La app avisa desde {AVISO_DIAS} días antes.</p>
          {ter.map((p) => {
            const e = estadoTerapia(p)
            const futuras = (p.fechas ?? []).filter((f) => f >= date)
            const nueva = fechaNueva[p.id] ?? ''
            return (
              <div className={'tri-row ' + (tomas[p.id] ?? '')} key={p.id}>
                <TriButton value={tomas[p.id] ?? null} onChange={(v) => marcar(p.id, v)} label={p.nombre} />
                <div>
                  <div onClick={() => setEditando(p)} style={{ cursor: 'pointer' }}><strong>{p.nombre}</strong>{detalle(p) ? <span className="lbl"> · {detalle(p)}</span> : null}</div>
                  {p.nota && <div className="muted small">{p.nota}</div>}
                  {p.cada_dias && !esAgendado(p) && <div className="muted small">Cada {p.cada_dias} días{p.inicio && p.inicio > date && !e.ultima ? ` · empieza el ${fmtDate(p.inicio)}` : ''}</div>}
                  <div className="small">{!listo ? <span className="muted">Cargando…</span> : e.prox ? <>Próxima: <strong>{fmtDate(e.prox)}</strong> ({cuando(e.prox)})</> : <span className="muted">Sin próxima fecha puesta</span>}</div>
                  <div className="muted small">{e.ultima ? `Última hecha: ${fmtDate(e.ultima)}` : 'Ninguna hecha todavía'}{e.sinMarcar.length > 0 ? ` · sin marcar: ${e.sinMarcar.map((f) => fmtDate(f)).join(', ')}` : ''}</div>
                  {esAgendado(p) && futuras.length > 0 && (
                    <div className="chips" style={{ margin: '.4rem 0' }}>
                      {futuras.map((f) => (
                        <span className="chip" key={f} style={{ cursor: 'default' }}>
                          {fmtDate(f)} <button type="button" className="quitar" aria-label={`Quitar el ${fmtDate(f)}`} onClick={() => ponerFechas(p, (p.fechas ?? []).filter((x) => x !== f))}>×</button>
                        </span>
                      ))}
                    </div>
                  )}
                  {esAgendado(p) && <form className="row" style={{ margin: '.4rem 0' }} onSubmit={(ev) => { ev.preventDefault(); if (nueva) { ponerFechas(p, [...(p.fechas ?? []), nueva]); setFechaNueva((x) => ({ ...x, [p.id]: '' })) } }}>
                    <input type="date" aria-label={`Fecha nueva de ${p.nombre}`} style={{ width: '10.5rem' }} value={nueva} onChange={(ev) => setFechaNueva((x) => ({ ...x, [p.id]: ev.target.value }))} />
                    <button className="btn sm secondary" disabled={!nueva}>Añadir fecha</button>
                  </form>}
                  {retirarLink(p)}
                </div>
              </div>
            )
          })}
        </Plegable>
      )}

      {cambios.length > 0 && (
        <div className="notice cambios">
          <strong>{esHoy ? 'Hoy cambia tu pauta' : 'Este día cambió la pauta'}</strong>
          <ul>
            {cambios.map((x) => <li key={x.p.id}><strong>{x.p.nombre}</strong>: {x.texto}</li>)}
          </ul>
        </div>
      )}

      {hoy.length + fut.length > 0 && (
        <Section title={<span className="nl-junto">{esHoy ? 'Tomas de hoy' : `Tomas del ${fmtDate(date)}`} <button type="button" className={'nl-ayuda mini' + (nota ? ' on' : '')} aria-label={nota ? 'Cerrar la explicación' : 'Ver la explicación'} aria-expanded={nota} onClick={(e) => { e.preventDefault(); e.stopPropagation(); setNota(!nota) }}>{nota ? '×' : '?'}</button></span>} open>
          {nota && <div className="nl-nota" style={{ marginBottom: '.75rem' }}><p>Un toque: ✓ tomado · dos: ✗ no tomado · tres: NP no precisa. Toca el nombre de un momento para marcar toda su columna. Para pasar un producto a otro momento, toca «Modificar».{porHecho && ' Lo que tomas cada día ya sale marcado: tócalo solo el día que no lo tomes.'}</p></div>}
          <div className="table-wrap">
            <table className="table tomas">
              <thead>
                <tr>
                  <th>Producto</th>
                  {columnas.map(([k, l]) => (
                    <th key={k} style={{ textAlign: 'center' }}>
                      <button type="button" className="btn sm ghost" style={{ padding: '.2rem .4rem', fontSize: '.75rem' }} onClick={() => marcarColumna(k)} title="Marcar todo lo de este momento">{l}</button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {hoy.map((p) => (
                  <tr key={p.id} className={resaltar.has(p.id) || p.urgente ? 'cambio-hoy' : undefined}>
                    <td>
                      <div onClick={() => setEditando(original(p))} style={{ cursor: 'pointer' }}>
                        {p.nombre}
                        {resaltar.has(p.id) && <span className="tag-cambio">{resaltar.get(p.id)}</span>}
                        {p.urgente && <span className="tag-cambio">Urgente: retomar</span>}
                        {detalle(p) && <div className="meta">{detalle(p)}</div>}
                        <div className="meta supl-fechas">{fechasTxt(p, date)}</div>
                        {p.nota && <div className="meta">{p.nota}</div>}
                      </div>
                      {retirarLink(p)}
                    </td>
                    {columnas.map(([k, l]) => (
                      <td key={k} style={{ textAlign: 'center' }}>
                        {momentosDe(p).includes(k) && <TriButton value={vistas[clave(p, k)] ?? null} onChange={(v) => marcar(clave(p, k), v)} label={`${p.nombre} · ${l}`} />}
                      </td>
                    ))}
                  </tr>
                ))}
                {fut.map((p) => (
                  <tr key={p.id} className="futuro">
                    <td colSpan={columnas.length + 1}>
                      <div>
                        {p.nombre}
                        <div className="meta">{[detalle(p), momentosTxt(p)].filter(Boolean).join(' · ')}</div>
                        <div className="empieza">Empieza el {fmtDate(p.inicio)} ({cuando(p.inicio!)})</div>
                      </div>
                      {retirarLink(p)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      {libres.length > 0 && (
        <Section title={esHoy ? 'Hoy no toca' : 'Ese día no tocaba'} open>
          {libres.map((p) => {
            const v = vuelve(lista, p, date)
            return (
              <div className="supl-espera" key={p.id}>
                <div>
                  <strong>{p.nombre}</strong>{detalle(p) ? <span className="muted small"> · {detalle(p)}</span> : null}
                  <div className="small">{v ? `Vuelve a tocar: ${fmtDate(v)} (${momentosTxt(p)})` : 'Ya no quedan más tomas'}</div>
                  <div className="muted small">{fechasTxt(p, date)}</div>
                </div>
                {retirarLink(p)}
              </div>
            )
          })}
        </Section>
      )}

      {espera.length > 0 && (
        <Section title="En espera" open>
          <p className="muted small">No cuenta en las tomas ni te avisa. Cuando lo empieces, se guarda la fecha.</p>
          {espera.map((p) => (
            <div className="supl-espera" key={p.id}>
              <div>
                <strong>{p.nombre}</strong>{detalle(p) ? <span className="muted small"> · {detalle(p)}</span> : null}
                {planTxt(p) && <div className="small">{planTxt(p)}</div>}
                <div className="small">{p.espera}</div>
                <button type="button" className="linkbtn small" onClick={() => setEditando(p)}>Modificar</button>
              </div>
              {esHoy && (empezando === p.id
                ? <span className="small">¿Empezarlo hoy? <button type="button" className="linkbtn" onClick={() => { empezarHoy(p); setEmpezando(null) }}>Sí</button> · <button type="button" className="linkbtn" onClick={() => setEmpezando(null)}>No</button></span>
                : <button type="button" className="btn sm secondary" onClick={() => setEmpezando(p.id)}>Lo empiezo hoy</button>)}
            </div>
          ))}
        </Section>
      )}

      {per.length > 0 && (
        <Section title="Cada cierto tiempo" open>
          {per.map((p) => {
            const e = estadoPeriodico(p)
            return (
              <div className={'tri-row ' + (tomas[p.id] ?? '')} key={p.id}>
                <TriButton value={tomas[p.id] ?? null} onChange={(v) => marcar(p.id, v)} label={p.nombre} />
                <div>
                  <div onClick={() => setEditando(p)} style={{ cursor: 'pointer' }}><strong>{p.nombre}</strong>{detalle(p) ? <span className="lbl"> · {detalle(p)}</span> : null}</div>
                  {p.nota && <div className="muted small">{p.nota}</div>}
                  <div className="muted small">Cada {p.cada_dias} días · {e.u ? `última: ${fmtDate(e.u)}${e.dias ? ` (hace ${e.dias} días)` : ' (hoy)'}` : p.inicio && p.inicio > date ? `empieza el ${fmtDate(p.inicio)}` : 'sin registrar todavía'}</div>
                  {retirarLink(p)}
                </div>
              </div>
            )
          })}
        </Section>
      )}
    </div>
  )
}

/** Alta y edición de un producto. */
type Modo = 'diario' | 'cada' | 'fechas'
function Formulario({ producto, guardar, cancelar }: { producto: Producto | null; guardar: (p: Producto, desde?: string) => void; cancelar: () => void }) {
  const [p, setP] = useState<Producto>(producto ?? { id: nuevoId(), nombre: '', momentos: [] })
  const [modo, setModo] = useState<Modo>(producto && esAgendado(producto) ? 'fechas' : producto?.cada_dias ? 'cada' : 'diario')
  const [desde, setDesde] = useState(todayStr())
  const [fecha, setFecha] = useState('')
  const caja = useRef<HTMLFormElement>(null)
  useEffect(() => { caja.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, [])
  const cambia = (patch: Partial<Producto>) => setP((x) => ({ ...x, ...patch }))
  const alternar = <T,>(arr: T[] | undefined, v: T) => ((arr ?? []).includes(v) ? (arr ?? []).filter((x) => x !== v) : [...(arr ?? []), v])
  const texto = (k: 'nombre' | 'marca' | 'dosis' | 'pautado_por' | 'nota') => ({ value: p[k] ?? '', onChange: (e: { target: { value: string } }) => cambia({ [k]: e.target.value }) })
  const ok = p.nombre.trim().length > 0
  const enEsp = !!p.espera
  /** Ya hay un cambio de pauta programado: el formulario enseña la futura. */
  const cambioFuturo = producto && !enEsp ? (producto.historial ?? []).map((h) => h.hasta).filter((h) => h > todayStr()).sort().pop() : undefined
  const limpiar = (): Producto => {
    const out: Producto = { id: p.id, nombre: p.nombre.trim() }
    for (const k of ['marca', 'composicion', 'dosis', 'pautado_por', 'nota', 'via', 'inicio', 'retirado', 'espera'] as const) { const v = p[k]?.trim(); if (v) out[k] = v }
    if (modo === 'diario') {
      if (p.momentos?.length) out.momentos = MOMENTOS.map(([k]) => k as string).filter((k) => p.momentos!.includes(k))
      if (p.alternos) out.alternos = p.alternos
      else if (p.dias?.length) out.dias = [...p.dias].sort()
      if (enEsp && p.arranque) out.arranque = { meses: p.arranque.meses, ...(p.arranque.momentos?.length ? { momentos: MOMENTOS.map(([k]) => k as string).filter((k) => p.arranque!.momentos!.includes(k)) } : {}) }
      if (enEsp && p.meses) out.meses = p.meses
      if (p.auto) out.auto = p.auto
      if (p.si_precisa) out.si_precisa = true
      if (p.urgente) out.urgente = true
    }
    if (modo === 'cada' && p.cada_dias) out.cada_dias = p.cada_dias
    if (modo === 'fechas') out.fechas = [...new Set(p.fechas ?? [])].sort()
    return out
  }
  // Solo se pregunta desde cuándo si de verdad cambian los momentos, los días o la dosis de algo diario.
  const cambiaPauta = !!producto && !enEsp && modo === 'diario' && !esAgendado(producto) && !producto.cada_dias && !mismaPauta(producto, limpiar())
  return (
    <form className="card" ref={caja} style={{ scrollMarginTop: '4rem' }} onSubmit={(e) => { e.preventDefault(); if (ok) guardar(limpiar(), cambiaPauta ? desde || undefined : undefined) }}>
      <h2 style={{ marginTop: 0 }}>{producto ? 'Editar producto' : 'Nuevo producto'}</h2>
      {cambioFuturo && <div className="notice small">Aquí ves la pauta que empieza el {fmtDate(cambioFuturo)}. Hasta entonces: {momentosTxt(enFecha(producto!, todayStr()))}, {diasTxt(enFecha(producto!, todayStr()))}. Si cambias momentos, días o dosis con una fecha anterior, la sustituyes.</div>}
      <Field label="Nombre comercial"><input type="text" required autoFocus {...texto('nombre')} /></Field>
      <Field label="Laboratorio / marca"><input type="text" {...texto('marca')} /></Field>
      <Field label="Composición (copiar de la etiqueta)"><textarea value={p.composicion ?? ''} onChange={(e) => cambia({ composicion: e.target.value })} /></Field>
      <div className="grid2">
        <Field label="Dosis por toma"><input type="text" placeholder="1 cápsula, 5 ml…" {...texto('dosis')} /></Field>
        <Field label="Pautado por"><input type="text" {...texto('pautado_por')} /></Field>
      </div>
      <div className="field">
        <span>Cuándo se toma</span>
        <div className="chips">
          {([['diario', 'A diario o por días de la semana'], ['fechas', 'En fechas que pongo yo'], ['cada', 'Cada cierto número de días']] as const).map(([k, l]) => <button type="button" key={k} className={'chip ' + (modo === k ? 'on' : '')} aria-pressed={modo === k} onClick={() => setModo(k)}>{l}</button>)}
        </div>
      </div>
      {modo === 'diario' && <>
      <div className="field">
        <span>Momentos del día</span>
        <div className="chips">
          {MOMENTOS.map(([k, l]) => <button type="button" key={k} className={'chip ' + (p.momentos?.includes(k) ? 'on' : '')} aria-pressed={!!p.momentos?.includes(k)} onClick={() => cambia({ momentos: alternar(p.momentos, k) })}>{l}</button>)}
        </div>
        <div className="muted small">Si no se marca ninguno, aparece como «a demanda».</div>
      </div>
      <div className="field">
        <span>Días de la semana</span>
        <div className="chips">
          {DIAS.map((l, i) => <button type="button" key={l} className={'chip ' + (!p.alternos && p.dias?.includes(i) ? 'on' : '')} aria-pressed={!p.alternos && !!p.dias?.includes(i)} onClick={() => cambia({ dias: alternar(p.dias, i), alternos: undefined })}>{l}</button>)}
          <button type="button" className={'chip ' + (p.alternos ? 'on' : '')} aria-pressed={!!p.alternos} onClick={() => cambia(p.alternos ? { alternos: undefined } : { alternos: enEsp ? ALTERNOS_AL_EMPEZAR : todayStr(), dias: undefined })}>Días alternos</button>
        </div>
        <div className="muted small">{p.alternos ? 'Un día sí y otro no.' : 'Si no se marca ninguno, todos los días.'}</div>
      </div>
      {p.alternos && !enEsp && (
        <Field label="Primer día de los alternos" hint="Ese día toca, el siguiente no, y así sucesivamente.">
          <input type="date" required value={p.alternos} onChange={(e) => { if (e.target.value) cambia({ alternos: e.target.value }) }} />
        </Field>
      )}
      {enEsp && (
        <div className="field">
          <span>Al empezar, otra pauta</span>
          <div className="chips">
            <button type="button" className={'chip ' + (p.arranque ? 'on' : '')} aria-pressed={!!p.arranque} onClick={() => cambia({ arranque: p.arranque ? undefined : { meses: 1, momentos: [] } })}>Los primeros meses son distintos</button>
          </div>
          {p.arranque && <>
            <div className="chips" style={{ marginTop: '.4rem' }}>
              {MOMENTOS.map(([k, l]) => <button type="button" key={k} className={'chip ' + (p.arranque!.momentos?.includes(k) ? 'on' : '')} aria-pressed={!!p.arranque!.momentos?.includes(k)} aria-label={`Al empezar: ${l}`} onClick={() => cambia({ arranque: { ...p.arranque!, momentos: alternar(p.arranque!.momentos, k) } })}>{l}</button>)}
            </div>
            <div className="muted small">Todos los días. Después pasa solo a los momentos y días de arriba.</div>
            <Field label="Cuántos meses dura el principio"><input type="number" inputMode="numeric" min={1} value={p.arranque.meses} onChange={(e) => cambia({ arranque: { ...p.arranque!, meses: Math.max(1, Math.round(Number(e.target.value)) || 1) } })} /></Field>
          </>}
          <Field label="Meses en total (si tiene final)"><input type="number" inputMode="numeric" min={1} value={p.meses ?? ''} onChange={(e) => cambia({ meses: Math.round(Number(e.target.value)) || undefined })} /></Field>
        </div>
      )}
      <div className="field">
        <span>Cómo se marca</span>
        <div className="chips">
          <button type="button" className={'chip ' + (p.auto ? 'on' : '')} aria-pressed={!!p.auto} onClick={() => cambia(p.auto ? { auto: undefined } : { auto: todayStr(), si_precisa: undefined, urgente: undefined })}>Darlo por hecho cada día</button>
          <button type="button" className={'chip ' + (p.si_precisa ? 'on' : '')} aria-pressed={!!p.si_precisa} onClick={() => cambia(p.si_precisa ? { si_precisa: undefined } : { si_precisa: true, auto: undefined })}>Solo si precisa</button>
          <button type="button" className={'chip ' + (p.urgente ? 'on' : '')} aria-pressed={!!p.urgente} onClick={() => cambia(p.urgente ? { urgente: undefined } : { urgente: true, auto: undefined })}>Urgente retomar</button>
        </div>
      </div>
      {cambiaPauta && (
        <Field label="El cambio vale desde" hint="Los días anteriores conservan la pauta que tenían. Si era un error y quieres corregir todos los días, deja la fecha vacía.">
          <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
        </Field>
      )}
      </>}
      {modo === 'fechas' && (
        <div className="field">
          <span>Fechas de administración</span>
          <div className="chips">
            {[...(p.fechas ?? [])].sort().map((f) => (
              <span className="chip" key={f} style={{ cursor: 'default' }}>
                {fmtDate(f)} <button type="button" className="quitar" aria-label={`Quitar el ${fmtDate(f)}`} onClick={() => cambia({ fechas: (p.fechas ?? []).filter((x) => x !== f) })}>×</button>
              </span>
            ))}
          </div>
          <div className="row" style={{ marginTop: '.4rem' }}>
            <input type="date" aria-label="Fecha nueva" style={{ width: '10.5rem' }} value={fecha} onChange={(e) => setFecha(e.target.value)} />
            <button type="button" className="btn sm secondary" disabled={!fecha} onClick={() => { cambia({ fechas: [...(p.fechas ?? []), fecha] }); setFecha('') }}>Añadir fecha</button>
          </div>
          <div className="muted small">También se pueden añadir después, desde la propia página de Suplementos.</div>
        </div>
      )}
      <div className="grid2">
        <Field label="Vía">
          <select value={p.via ?? ''} onChange={(e) => cambia({ via: e.target.value })}>
            <option value="">—</option>
            {VIAS.map((v) => <option key={v}>{v}</option>)}
          </select>
        </Field>
        <Field label="Inicio"><input type="date" value={p.inicio ?? ''} onChange={(e) => cambia({ inicio: e.target.value })} /></Field>
        {modo === 'diario' && !enEsp && <Field label="Último día (si tiene final)"><input type="date" min={p.inicio} value={ultimoDia(p) ?? ''} onChange={(e) => cambia({ retirado: e.target.value ? addDays(e.target.value, 1) : undefined })} /></Field>}
      </div>
      {modo === 'cada' && (
        <Field label="Cada cuántos días" hint="Por ejemplo 15. Avisa cuando toca y no cuenta en las tomas diarias.">
          <input type="number" inputMode="numeric" min={1} value={p.cada_dias ?? ''} onChange={(e) => cambia({ cada_dias: Number(e.target.value) || undefined })} />
        </Field>
      )}
      <Field label="Nota"><input type="text" placeholder="Pauta, subida de dosis, condición…" {...texto('nota')} /></Field>
      <div className="row">
        <button className="btn" disabled={!ok}>Guardar</button>
        <button type="button" className="btn ghost" onClick={cancelar}>Cancelar</button>
      </div>
    </form>
  )
}
