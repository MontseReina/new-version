import { useState } from 'react'
import { Plegable, Stepper } from '../../components/ui'
import { todayStr } from '../../lib/dates'
import { Bristol } from './Bristol'
import { DatosEpisodio, HaciaDonde } from './DatosEpisodio'
import { COMIDAS, HECES_COLORES, HECES_MARCAS, ORINA_COLORES, ORINA_NOMBRES, alternar, episodiosOpcion, lineaMedida, tieneEscala, conAlgo, sintomaDelCubo, tomasDeEpisodio, tiposEpisodio, type Deposicion, type Detalle, type Grupo, type SintDia, textoTiempo, textoReaccion } from './logica'
import { emojiOpcion } from './emojis'
import { useSettings } from '../../store/useSettings'
import { sintomasDe, type SamaCfg } from '../sama/logica'

const DIEZ = Array.from({ length: 10 }, (_, i) => i + 1)
const ahora = () => new Date().toTimeString().slice(0, 5)
/** Una línea con lo esencial de un episodio plegado: hora, intensidad, duración e ingreso. */
const resumenEpisodio = (x: Detalle) => [
  x.hora,
  x.gravedad != null && `intensidad ${x.gravedad}/10`,
  textoTiempo(x.duracion) && `duró ${textoTiempo(x.duracion)}`,
  x.conocimiento && 'pérdida de conocimiento',
  x.urgencias && '🚑 urgencias',
].filter(Boolean).join(' · ') || 'sin datos'

/** Grupos de síntomas del día, para marcar con un toque. Lo usan Disautonomía y Ciclo menstrual:
 *  los dos escriben en el mismo registro diario ('sintomas'), cada uno con sus grupos. */
export function Grupos({ grupos, d, set, date, acciones = [], disabled, plegables }: { grupos: Grupo[]; d: SintDia; set: (patch: SintDia | ((actual: SintDia) => SintDia)) => void; date: string; acciones?: string[]; disabled?: boolean; plegables?: boolean }) {
  const [samaCfg] = useSettings<SamaCfg>('sama')
  const delCubo = sintomasDe(samaCfg)
  const seguidas = (samaCfg?.otros ?? []).map((o) => o.id)
  const marcar = (g: Grupo, id: string) => set((dd) => ({ sel: { ...(dd.sel ?? {}), [g.id]: alternar(g, dd.sel?.[g.id] ?? [], id) } }))
  const nuevoEpisodio = (): Detalle => (date === todayStr() ? { hora: ahora() } : {})
  /** Episodios de una opción marcada (al menos uno), leídos del día que se pasa. */
  const episodiosDe = (dd: SintDia, g: Grupo, id: string) => {
    const xs = episodiosOpcion(dd.det?.[g.id]?.[id])
    return xs.length ? xs : [{}]
  }
  const episodios = (g: Grupo, id: string) => episodiosDe(d, g, id)
  /** Cambia un episodio. Siempre sobre el valor más reciente, para no perder lo escrito justo antes. */
  const detalle = (g: Grupo, id: string, i: number, patch: Detalle) => set((dd) => ({
    det: { ...(dd.det ?? {}), [g.id]: { ...(dd.det?.[g.id] ?? {}), [id]: episodiosDe(dd, g, id).map((x, k) => (k === i ? { ...x, ...patch } : x)) } },
  }))
  /** Grupo en el que se está eligiendo el tipo de un episodio nuevo. */
  const [eligiendo, setEligiendo] = useState<string | null>(null)
  /** Episodio pendiente de confirmar que se quita («grupo|tipo|índice»). */
  const [quitando, setQuitando] = useState<string | null>(null)
  /** Todos los episodios del día de un grupo, de cualquier tipo, ordenados por hora (sin hora, al final). */
  const episodiosDia = (g: Grupo) => (g.opciones ?? [])
    .filter((o) => (d.sel?.[g.id] ?? []).includes(o.id))
    .flatMap((o) => episodios(g, o.id).map((x, i) => ({ o, i, x })))
    .sort((a, b) => (a.x.hora || '99:99').localeCompare(b.x.hora || '99:99'))
  /** Crea un episodio del tipo elegido. Los que ya había se conservan y se pliegan, para que el nuevo se vea claro. */
  const nuevo = (g: Grupo, id: string) => {
    set((dd) => {
      const marcadas = dd.sel?.[g.id] ?? []
      const dg: Record<string, Detalle[]> = {}
      for (const t of marcadas) dg[t] = episodiosDe(dd, g, t).map((x) => ({ ...x, guardado: true }))
      dg[id] = [...(marcadas.includes(id) ? dg[id] : []), nuevoEpisodio()]
      return {
        sel: { ...(dd.sel ?? {}), [g.id]: marcadas.includes(id) ? marcadas : [...marcadas, id] },
        det: { ...(dd.det ?? {}), [g.id]: { ...(dd.det?.[g.id] ?? {}), ...dg } },
      }
    })
    setEligiendo(null)
  }
  /** Quita un episodio; si era el único de su tipo, el tipo deja de estar marcado ese día.
   *  Con «extra», el episodio pasa a guardarse bajo otro tipo (al cambiar su primer tipo). */
  const quitar = (g: Grupo, id: string, i: number, extra?: { id: string; x: Detalle }) => set((dd) => {
    const marcadas = dd.sel?.[g.id] ?? []
    const dg = { ...(dd.det?.[g.id] ?? {}) }
    let sel = marcadas
    const resto = episodiosDe(dd, g, id).filter((_, k) => k !== i)
    if (resto.length) dg[id] = resto
    else { delete dg[id]; sel = sel.filter((y) => y !== id) }
    if (extra) {
      dg[extra.id] = sel.includes(extra.id) ? [...episodiosDe(dd, g, extra.id), extra.x] : [extra.x]
      if (!sel.includes(extra.id)) sel = [...sel, extra.id]
    }
    return { sel: { ...(dd.sel ?? {}), [g.id]: sel }, det: { ...(dd.det ?? {}), [g.id]: dg } }
  })
  /** Marca o desmarca un tipo en un episodio (puede tener varios, siempre al menos uno).
   *  Se guarda bajo su primer tipo; si se desmarca ese, pasa con todo lo escrito al siguiente. */
  const tocarTipo = (g: Grupo, de: string, i: number, t: string) => {
    const x = episodios(g, de)[i]
    const ts = tiposEpisodio(de, x)
    const nuevos = ts.includes(t) ? ts.filter((y) => y !== t) : [...ts, t]
    if (!nuevos.length) return
    const resto = nuevos.slice(1)
    if (nuevos[0] === de) detalle(g, de, i, { tipos: resto.length ? resto : null })
    else quitar(g, de, i, { id: nuevos[0], x: { ...x, tipos: resto.length ? resto : null } })
  }

  const heces = d.heces ?? []
  const ponerDepo = (i: number, patch: Deposicion) => set({ heces: heces.map((x, k) => (k === i ? { ...x, ...patch } : x)) })

  const escala = (g: Grupo) => {
    const v = d.escala?.[g.id]
    return (
      <>
        <div className="seg escala fina" role="group" aria-label={`${g.nombre}, de 0 a 10`}>
          {[0, ...DIEZ].map((n) => <button type="button" key={n} className={v === n ? 'on' : ''} aria-pressed={v === n} onClick={() => set({ escala: { ...(d.escala ?? {}), [g.id]: v === n ? null : n } })}>{n}</button>)}
        </div>
        {(g.min_txt || g.max_txt) && <div className="muted small" style={{ marginTop: '.3rem' }}>{[g.min_txt && `0 ${g.min_txt}`, g.max_txt && `10 ${g.max_txt}`].filter(Boolean).join(' · ')}</div>}
      </>
    )
  }
  /** Grupos de episodios (Disautonomía): cada episodio lleva dentro su tipo, su hora y sus datos.
   *  Arriba no hay chips generales: se abre un episodio y dentro se elige qué fue. */
  const episodiosGrupo = (g: Grupo) => {
    const lista = episodiosDia(g)
    const opciones = g.opciones ?? []
    const nombreTipo = (o: { nombre: string }) => <>{emojiOpcion(g, o.nombre) && <span className="chip-emoji" aria-hidden="true">{emojiOpcion(g, o.nombre)} </span>}{o.nombre}</>
    return (
      <>
        {lista.length === 0 && <p className="muted small" style={{ margin: '0 0 .4rem' }}>Hoy sin episodios.</p>}
        {lista.map(({ o, i, x }, n) => {
          const ts = tiposEpisodio(o.id, x)
          const nombres = ts.map((t) => opciones.find((y) => y.id === t)?.nombre ?? t).join(' + ')
          const quien = `episodio ${n + 1} (${nombres})`
          if (x.guardado) return (
            <div className="depo epi-plegado" key={`${o.id}-${i}`}>
              <div className="row between">
                <span className="small"><strong>Episodio {n + 1} · {nombres}</strong>{' · '}{resumenEpisodio(x)}</span>
                <button type="button" className="linkbtn" aria-expanded={false} aria-label={`Desplegar ${quien}`} onClick={() => detalle(g, o.id, i, { guardado: null })}>Desplegar ▾</button>
              </div>
            </div>
          )
          return (
            <div className="depo" key={`${o.id}-${i}`}>
              <div className="row between">
                <strong className="small">Episodio {n + 1}</strong>
                {quitando === `${g.id}|${o.id}|${i}` ? (
                  <span className="row small" style={{ gap: '.5rem' }}>
                    <span>¿Quitar este episodio?</span>
                    <button type="button" className="linkbtn" onClick={() => { quitar(g, o.id, i); setQuitando(null) }}>Sí, quitar</button>
                    <button type="button" className="linkbtn" onClick={() => setQuitando(null)}>No</button>
                  </span>
                ) : <button type="button" className="linkbtn" onClick={() => setQuitando(`${g.id}|${o.id}|${i}`)}>Quitar</button>}
              </div>
              <div className="field epi-tipo">
                <span>Tipo <span className="muted small">(puedes marcar varios)</span></span>
                <div className="chips" role="group" aria-label={`Tipos del episodio ${n + 1}`}>
                  {opciones.map((t) => { const on = ts.includes(t.id); return <button type="button" key={t.id} className={'chip ' + (on ? 'on' : '')} aria-pressed={on} onClick={() => tocarTipo(g, o.id, i, t.id)}>{nombreTipo(t)}</button> })}
                </div>
              </div>
              <div className="row" style={{ marginTop: '.3rem' }}>
                <label className="row small" style={{ gap: '.4rem' }}>
                  <span className="muted">Hora</span>
                  <input type="time" aria-label={`Hora del ${quien}`} style={{ width: '7.5rem' }} value={x.hora ?? ''} onChange={(e) => detalle(g, o.id, i, { hora: e.target.value || null })} />
                </label>
                <button type="button" className={'chip alerta ' + (x.urgencias ? 'on' : '')} aria-pressed={!!x.urgencias} onClick={() => detalle(g, o.id, i, { urgencias: !x.urgencias })}>🚑 Ingreso en urgencias</button>
              </div>
              <div className="escala-fila">
                <span>Intensidad</span>
                <div className="seg escala fina diez" role="group" aria-label={`Intensidad del ${quien}, de 1 a 10`}>
                  {DIEZ.map((k) => <button type="button" key={k} className={x.gravedad === k ? 'on' : ''} aria-pressed={x.gravedad === k} onClick={() => detalle(g, o.id, i, { gravedad: x.gravedad === k ? null : k })}>{k}</button>)}
                </div>
              </div>
              {tomasDeEpisodio(d, g.id, o.id, x.hora).map((t, k) => (
                <div key={k} className="epi-tomas small">🩺 <b>Constantes de la toma esporádica</b>{t.hora ? ` (${t.hora})` : ''}: {lineaMedida({ ...t, cuando: null, tipos: null, tipo: null })}</div>
              ))}
              {/postprandial/i.test(nombres) && (d.reacciones ?? []).length > 0 && (
                <div className="epi-tomas small">🍽️ <b>Reacciones al comer de este día</b> (se anotan en Nutrición e hidratación):
                  <ul style={{ margin: '.2rem 0 0', paddingLeft: '1.1rem' }}>{(d.reacciones ?? []).map((r, k) => <li key={k}>{textoReaccion(r)}</li>)}</ul>
                </div>
              )}
              <DatosEpisodio x={x} quien={quien} poner={(patch) => detalle(g, o.id, i, patch)} />
              <div className="field epi-hice">
                <span>Qué hice</span>
                {acciones.length > 0 && (
                  <div className="chips">
                    {acciones.map((a) => {
                      const on = (x.acciones ?? []).includes(a)
                      return <button type="button" key={a} className={'chip ' + (on ? 'on' : '')} aria-pressed={on} onClick={() => detalle(g, o.id, i, { acciones: on ? (x.acciones ?? []).filter((y) => y !== a) : [...(x.acciones ?? []), a] })}>{a}</button>
                    })}
                  </div>
                )}
                <textarea aria-label={`Qué hice en el ${quien}`} rows={2} placeholder="Qué tomé, qué hice, cómo evolucionó…" value={x.hice ?? ''} onChange={(e) => detalle(g, o.id, i, { hice: e.target.value || null })} />
              </div>
              <HaciaDonde x={x} quien={quien} poner={(patch) => detalle(g, o.id, i, patch)} />
              <div className="row epi-guardar">
                <button type="button" className="btn sm" aria-label={`Guardar y plegar el ${quien}`} onClick={() => detalle(g, o.id, i, { guardado: true })}>Guardar</button>
              </div>
            </div>
          )
        })}
        {eligiendo === g.id ? (
          <div className="depo">
            <div className="row between">
              <strong className="small">Nuevo episodio · ¿qué tipo? <span className="muted">(dentro puedes añadir más)</span></strong>
              <button type="button" className="linkbtn" onClick={() => setEligiendo(null)}>Cancelar</button>
            </div>
            <div className="chips" style={{ marginTop: '.4rem' }}>
              {opciones.map((t) => <button type="button" key={t.id} className="chip" onClick={() => nuevo(g, t.id)}>{nombreTipo(t)}</button>)}
              {!opciones.length && <span className="muted small">Sin tipos todavía. Añádelos en «Editar mis grupos».</span>}
            </div>
          </div>
        ) : (
          <div className="row" style={{ marginTop: '.5rem' }}>
            <button type="button" className="btn sm secondary" onClick={() => setEligiendo(g.id)}>+ Nuevo episodio</button>
          </div>
        )}
        {tieneEscala(g) && <div style={{ marginTop: '.6rem' }}>{escala(g)}</div>}
      </>
    )
  }
  const bloque = (g: Grupo) => {
    switch (g.tipo) {
      case 'hambre':
        return (
          <>
            {COMIDAS.map(([k, l]) => (
              <div className="escala-fila" key={k}>
                <span>{l}</span>
                <div className="seg escala fina" role="group" aria-label={`Hambre antes de ${l.toLowerCase()}`}>
                  {[0, ...DIEZ].map((n) => <button type="button" key={n} className={d.hambre?.[k] === n ? 'on' : ''} aria-pressed={d.hambre?.[k] === n} onClick={() => set({ hambre: { ...(d.hambre ?? {}), [k]: d.hambre?.[k] === n ? null : n } })}>{n}</button>)}
                </div>
              </div>
            ))}
            <div className="muted small">0 nada de hambre · 10 muchísima</div>
            <div className="chips" style={{ marginTop: '.4rem' }}>
              <button type="button" className={'chip ' + (d.sin_hambre ? 'on' : '')} aria-pressed={!!d.sin_hambre} onClick={() => set({ sin_hambre: !d.sin_hambre })}>Como sin hambre</button>
            </div>
          </>
        )
      case 'heces':
        return (
          <>
            {heces.map((x, i) => (
              <div className="depo" key={i}>
                <div className="row between">
                  <strong className="small">Deposición {i + 1}</strong>
                  <button type="button" className="linkbtn" onClick={() => set({ heces: heces.filter((_, k) => k !== i) })}>Quitar</button>
                </div>
                <Bristol value={x.bristol ?? null} onChange={(v) => ponerDepo(i, { bristol: v })} />
                <div className="field">
                  <span>Color</span>
                  <div className="chips">
                    {HECES_COLORES.map(([k, l]) => <button type="button" key={k} className={'chip ' + (x.color === k ? 'on' : '')} aria-pressed={x.color === k} onClick={() => ponerDepo(i, { color: x.color === k ? null : k })}>{l}</button>)}
                  </div>
                </div>
                <div className="chips">
                  {HECES_MARCAS.map(([k, l]) => <button type="button" key={k} className={'chip ' + (x[k] ? 'on' : '') + (k === 'sangre' ? ' alerta' : '')} aria-pressed={!!x[k]} onClick={() => ponerDepo(i, { [k]: !x[k] })}>{l}</button>)}
                </div>
              </div>
            ))}
            <div className="row">
              <button type="button" className="btn sm secondary" onClick={() => set({ heces: [...heces, {}], sin_heces: null })}>+ Añadir deposición</button>
              {heces.length === 0 && <button type="button" className={'chip ' + (d.sin_heces ? 'on' : '')} aria-pressed={!!d.sin_heces} onClick={() => set({ sin_heces: !d.sin_heces })}>Hoy no ha habido</button>}
            </div>
          </>
        )
      case 'micciones':
        return (
          <>
            <div className="row">
              <Stepper value={d.micciones} onChange={(v) => set({ micciones: v })} max={40} />
              <span className="muted small">veces, aproximadamente</span>
            </div>
            <div className="field">
              <span>Color</span>
              <div className="urine">
                {ORINA_COLORES.map((col, i) => <button type="button" key={col} title={ORINA_NOMBRES[i]} aria-label={ORINA_NOMBRES[i]} aria-pressed={d.orina_color === i + 1} style={{ background: col }} className={d.orina_color === i + 1 ? 'on' : ''} onClick={() => set({ orina_color: d.orina_color === i + 1 ? null : i + 1 })} />)}
              </div>
              {d.orina_color ? <div className="muted small">{ORINA_NOMBRES[d.orina_color - 1]}</div> : null}
            </div>
            <div className="chips">
              <button type="button" className={'chip ' + (d.orina_olor ? 'on' : '')} aria-pressed={!!d.orina_olor} onClick={() => set({ orina_olor: !d.orina_olor })}>Con olor</button>
            </div>
          </>
        )
      case 'escala':
        return escala(g)
      case 'texto':
        return <textarea aria-label={g.nombre} placeholder="Escribe lo que quieras anotar de hoy" value={d.texto?.[g.id] ?? ''} onChange={(e) => set({ texto: { ...(d.texto ?? {}), [g.id]: e.target.value } })} />
      default: {
        const marcadas = d.sel?.[g.id] ?? []
        if (g.tipo === 'detalle') return episodiosGrupo(g)
        return (
          <>
            <div className="chips">
              {(g.opciones ?? []).map((o) => {
                const on = marcadas.includes(o.id)
                return <button type="button" key={o.id} className={'chip ' + (on ? 'on' : '')} aria-pressed={on} onClick={() => marcar(g, o.id)}>{emojiOpcion(g, o.nombre) && <span className="chip-emoji" aria-hidden="true">{emojiOpcion(g, o.nombre)} </span>}{o.nombre}</button>
              })}
              {!g.opciones?.length && <span className="muted small">Sin opciones todavía. Añádelas en «Editar mis grupos».</span>}
            </div>
            {/* Casillas que alimentan el cubo de SAMA (0.52.0): al marcarlas piden su intensidad, y el cubo la lee de aquí. */}
            {(g.opciones ?? []).filter((o) => marcadas.includes(o.id) && (sintomaDelCubo(o.nombre, delCubo) || seguidas.includes(o.id))).map((o) => {
              const cubo = !!sintomaDelCubo(o.nombre, delCubo)
              const v = d.fuerza?.[o.id] ?? null
              const poner = (n: number) => set((dd) => ({ fuerza: { ...(dd.fuerza ?? {}), [o.id]: Math.max(0, Math.min(10, n)) } }))
              return (
                <div className="sama-sintoma fuerza" key={'f-' + o.id}>
                  <div className="row between"><strong>{o.nombre}: intensidad</strong><strong className="sama-v">{v ?? '—'}</strong></div>
                  <div className="sama-linea">
                    <button type="button" aria-label={`Bajar la intensidad de ${o.nombre}`} onClick={() => poner((v ?? 0) - 1)}>−</button>
                    <input type="range" min={0} max={10} step={1} aria-label={`Intensidad de ${o.nombre}`} aria-valuetext={v == null ? 'Sin puntuar' : String(v)} value={v ?? 0} onChange={(e) => poner(Number(e.target.value))} />
                    <button type="button" aria-label={`Subir la intensidad de ${o.nombre}`} onClick={() => poner((v ?? 0) + 1)}>+</button>
                  </div>
                  <div className="muted small">0 nada · 10 lo peor. {cubo ? 'La lee el cubo de SAMA.' : 'Se ve en SAMA, sin sumar al cubo.'}</div>
                </div>
              )
            })}
            {tieneEscala(g) && <div style={{ marginTop: '.6rem' }}>{escala(g)}</div>}
          </>
        )
      }
    }
  }

  return (
    <fieldset className="sint" disabled={disabled}>
      {grupos.map((g) => (plegables ? (
        // Signos y síntomas (0.52.0): solo se ve el título de cada grupo, con una marca si ese día ya tiene algo anotado.
        <Plegable key={g.id} id={'signos-' + g.id} title={g.nombre} right={conAlgo(g, d) ? <span className="plegable-marca">✓ anotado</span> : null}>
          <div className="sint-grupo">{bloque(g)}</div>
        </Plegable>
      ) : (
        <div className="card sint-grupo" key={g.id}>
          <h3>{g.nombre}</h3>
          {bloque(g)}
        </div>
      )))}
    </fieldset>
  )
}
