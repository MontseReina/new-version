import { todayStr, nowHM } from '../../lib/dates'
import { useState, type ReactNode } from 'react'
import type { FcAlta } from '../oura/tipos'
import type { RelojDia, TaReloj } from '../reloj/tipos'
import { TestDePie, ahoraHMS, programarPitidos } from './TestDePie'
import { HIDRATACIONES, RESCATE_TIPOS, RESCATE_MIN, minTrasRescate, sumarMin, type Hidratacion, MIN_COMIDA, MOMENTOS, MOMENTOS_DIA, MOMENTOS_TEST_TARDE, SESIONES_TEST, esMomentoTest, etiquetaMomento, POSICIONES, SINTOMAS_TEST, TIPOS_MEDIDA, alternarTipo, avisosMedida, etiquetaMinComida, medidaConDatos, tiposDe, porDefectoMomento, subtomasDe, enviarAEpisodio, episodioDeToma, episodiosOpcion, moverHoraEpisodio, opcionesEnvioEpisodio, type CampoMedida, type Grupo, type Medida, type Momento, type SintDia } from './logica'

const num = (v: string) => (v === '' ? null : Number(v))
/** Iconos de los botones de la toma (0.31.0). */
const ICONO_POSICION: Record<string, string> = { tumbada: '🛏️', sentada: '🪑', de_pie: '🧍', caminando: '🚶' }
const ICONO_HIDRA: Record<string, string> = { sin: '🚫', con: '💧', rescate: '⚡' }
const ICONO_TIPO: Record<string, string> = { habitual: '📅', episodio: '⚠️', postprandial: '🍽️' }

/**
 * Constantes del día. Arriba, las ocho mediciones fijas (al levantarme, poslevantarme… antes de irme a la cama), plegadas:
 * al abrir una se rellena igual que cualquier toma («Poslevantarme» lleva el test de pie, con tomas a los 5 y 10 minutos; su reloj empieza al anotar «Al levantarme») y la toma se crea con la hora de ahora al anotar el primer dato.
 * Debajo, las esporádicas: cada «Registrar» abre una toma nueva con la hora de ahora (en el registro de hoy).
 * Las tensiones que llegaron del reloj: con un toque se guardan en la medición fija que corresponda o en cualquier otro momento
 * del día (si ese momento ya tiene toma, queda como esporádica de ese momento), con el pulso del reloj si lo había.
 * Desde la 0.27.0 los ratos de pulso alto (reloj y Oura) y «Siento taquicardia ahora» van en la hoja FC del día, no aquí.
 */
export function Constantes({ d, set, date, relojDia = null, momentos, esporadicas: conEsporadicas = true, titulo = '🩺 Constantes', intro, grupos = [], irAEpisodio }: {
  d: SintDia; set: (patch: SintDia | ((actual: SintDia) => SintDia)) => void; date: string; /** Ya no se usa aquí (ratos de Oura en FC del día). */ oura?: FcAlta[]; relojDia?: RelojDia | null
  /** Mediciones fijas que se enseñan aquí (por defecto, todas). Con «Al levantarme» va también el arranque del test de pie. */
  momentos?: Momento[]
  /** ¿Se enseñan las esporádicas? */
  esporadicas?: boolean
  titulo?: string
  intro?: string
  /** Grupos de episodios de Disautonomía: en las esporádicas, para enviar la toma a Episodio como disautonomía (0.29.0). */
  grupos?: Grupo[]
  /** Abre la hoja Episodio. */
  irAEpisodio?: () => void
}) {
  const xs = d.constantes ?? []
  const MOMS = momentos ? MOMENTOS.filter(([k]) => momentos.includes(k)) : MOMENTOS
  const conTest = MOMS.some(([k]) => esMomentoTest(k))
  // Test de pie de esta tarjeta: el de la tarde si enseña sus tomas; si no, el de la mañana.
  const S = SESIONES_TEST[MOMS.some(([k]) => MOMENTOS_TEST_TARDE.includes(k)) ? 'tarde' : 'manana']
  const tp = d[S.campo] ?? {}
  const ponerTest = (v: typeof tp) => set({ [S.campo]: v })
  const reloj = relojDia?.ta ?? []
  const [abierta, setAbierta] = useState<Momento | null>(null)
  const [otraDe, setOtraDe] = useState<string | null>(null)
  /** Esporádica desplegada (índice en `constantes`); las demás salen plegadas en una línea. */
  const [espAbierta, setEspAbierta] = useState<number | null>(null)
  /** Tomas en las que se ha pulsado «Anotar valor» en la glucosa o la saturación (0.31.0). */
  const [conValor, setConValor] = useState<Set<string>>(() => new Set())
  /** Minuto de pie que se ve en cada medición del test (0.31.0): una toma cada vez. */
  const [minSel, setMinSel] = useState<Partial<Record<Momento, number>>>({})
  const horaAhora = () => (date === todayStr() ? { hora: nowHM() } : {})
  /** i = -1: medición fija todavía sin toma; se crea al anotar el primer dato. */
  const poner = (i: number, patch: Medida, base?: Medida) => {
    if (i < 0 && base) {
      const nueva = { ...horaAhora(), ...base, ...patch }
      // Al anotar la toma tumbada del test («Al levantarme» o «Tarde · tumbada», hoy) empieza solo el reloj del test de pie.
      if (base.momento === S.tumbada && date === todayStr()) {
        programarPitidos()
        return set({ constantes: [...xs, nueva], [S.campo]: { ...tp, inicio: ahoraHMS(), sentada: null } })
      }
      return set({ constantes: [...xs, nueva] })
    }
    // Esporádica enviada a Episodio: si cambia la hora, su episodio cambia con ella.
    if (patch.hora !== undefined && xs[i]?.episodio_de) {
      return set((a) => ({ ...moverHoraEpisodio(a, (a.constantes ?? [])[i], patch.hora ?? null), constantes: (a.constantes ?? []).map((x, k) => (k === i ? { ...x, ...patch } : x)) }))
    }
    set({ constantes: xs.map((x, k) => (k === i ? { ...x, ...patch } : x)) })
  }
  // Al quitar una esporádica enviada a Episodio, su episodio se quita también si sigue vacío.
  const quitar = (i: number) => set((a) => {
    const unida = a.constantes?.[i]?.episodio_de ? enviarAEpisodio(a, i, null) : {}
    return { ...unida, constantes: (unida.constantes ?? a.constantes ?? []).filter((_, k) => k !== i) }
  })
  const envio = opcionesEnvioEpisodio(grupos)
  /** Envía la esporádica i a Episodio como esa disautonomía, o la desune si ya lo estaba. */
  const enviar = (i: number, opcion: string) => set((a) => {
    const x = (a.constantes ?? [])[i]
    if (!x || !envio) return {}
    const ya = x.episodio_de?.opcion === opcion
    return enviarAEpisodio(a, i, ya ? null : { grupo: envio.grupo.id, opcion }, /postprand/i.test(envio.ops.find((o) => o.id === opcion)?.nombre ?? ''))
  })
  const nueva = () => { setEspAbierta(xs.length); set({ constantes: [...xs, horaAhora()] }) }
  /** Toma en la que está abierto «Cambiar de momento» (clave del formulario) y aviso de dónde ha ido a parar (0.41.0). */
  const [moviendo, setMoviendo] = useState<string | null>(null)
  const [movida, setMovida] = useState<string | null>(null)
  /**
   * Reclasifica una toma ya guardada sin perder lo anotado (0.41.0): a otra medición fija (o a un minuto del test),
   * a esporádica o a una disautonomía. Si la fija de destino ya tiene datos, la toma entra como «otra toma» de ese momento.
   * Si estaba enviada a Episodio, se desune antes (y su episodio se quita si seguía vacío).
   */
  type Destino = { k: Momento; sub: number | null } | { esporadica: true } | { opcion: string }
  const mover = (i: number, dest: Destino, nombre: string) => {
    setMoviendo(null); setAbierta(null); setEspAbierta(null)
    const aqui = 'k' in dest ? MOMS.some(([k]) => k === dest.k) : conEsporadicas
    const hoja = 'k' in dest ? (esMomentoTest(dest.k) ? 'POTS' : 'Hipotensión') : 'Hipotensión'
    setMovida(`Toma de las ${xs[i]?.hora ?? 'sin hora'} movida a «${nombre}».${aqui ? '' : ` La tienes en la hoja ${hoja}.`}${'opcion' in dest ? ' Completa el episodio en la hoja Episodio.' : ''}`)
    set((a) => {
      let d0: SintDia = a
      if (a.constantes?.[i]?.episodio_de) d0 = { ...a, ...enviarAEpisodio(a, i, null) }
      const lista = d0.constantes ?? []
      const x = lista[i]
      if (!x) return {}
      const libre: Medida = { ...x, momento: null, min_de_pie: null, cuando: null, episodio_de: null }
      if ('k' in dest) {
        const n = lista.findIndex((z, m) => m !== i && z.momento === dest.k && (z.min_de_pie ?? null) === dest.sub)
        const def = porDefectoMomento(dest.k, dest.sub)
        if (n >= 0 && medidaConDatos(lista[n])) {
          return { ...d0, constantes: lista.map((z, m) => (m === i ? { ...libre, cuando: dest.k, tipo: null, tipos: def.tipos } : z)) }
        }
        const nueva: Medida = { ...libre, ...def, tipo: null, posicion: def.posicion ?? x.posicion ?? null }
        return { ...d0, constantes: lista.map((z, m) => (m === i ? nueva : z)).filter((_, m) => m !== n) }
      }
      if ('opcion' in dest) {
        if (!envio) return {}
        const post = /postprand/i.test(envio.ops.find((o) => o.id === dest.opcion)?.nombre ?? '')
        return { ...d0, ...enviarAEpisodio({ ...d0, constantes: lista.map((z, m) => (m === i ? libre : z)) }, i, { grupo: envio.grupo.id, opcion: dest.opcion }, post) }
      }
      return { ...d0, constantes: lista.map((z, m) => (m === i ? libre : z)) }
    })
  }
  /** Botón «Cambiar de momento» y sus opciones, para una toma ya guardada. */
  const cambiarMomento = (x: Medida, i: number, clave: string) => {
    const abierto = moviendo === clave
    const actual = (k: Momento, sub: number | null) => x.momento === k && (x.min_de_pie ?? null) === sub
    const ocupado = (k: Momento, sub: number | null) => xs.some((z, n) => n !== i && z.momento === k && (z.min_de_pie ?? null) === sub && medidaConDatos(z))
    const fijasDest = MOMENTOS.flatMap(([k, l]) => subtomasDe(k).map((sub) => ({ k, sub, l: sub ? `${l} ${sub}′` : l })))
      .filter((h) => !actual(h.k, h.sub))
    const esEsp = !x.momento && !x.cuando && !x.episodio_de
    return (
      <div className="toma-mover">
        <button type="button" className="linkbtn small" aria-expanded={abierto} onClick={() => setMoviendo(abierto ? null : clave)}>↔ Cambiar de momento {abierto ? '▴' : '▾'}</button>
        {abierto && <div className="toma-bloque">
          <p className="small muted" style={{ margin: '0 0 .3rem' }}>¿Te equivocaste al clasificarla? Elige dónde va. Se guarda todo lo anotado; solo cambia el momento. «+»: ese momento ya tiene toma y esta entra como otra toma suya.</p>
          <div className="chips" role="group" aria-label="Mover esta toma a">
            {fijasDest.map((h) => { const o = ocupado(h.k, h.sub); return <button type="button" key={h.k + (h.sub ?? '')} className="chip" onClick={() => mover(i, { k: h.k, sub: h.sub }, h.l)}>{h.l}{o ? ' +' : ''}</button> })}
            {!esEsp && <button type="button" className="chip" onClick={() => mover(i, { esporadica: true }, 'Esporádicas')}>Esporádica</button>}
          </div>
          {envio && <div className="row" style={{ gap: '.4rem', flexWrap: 'wrap', alignItems: 'center', marginTop: '.4rem' }}>
            <span className="small muted">¿Era una disautonomía?</span>
            {envio.ops.filter((o) => x.episodio_de?.opcion !== o.id).map((o) => <button type="button" key={o.id} className="chip" onClick={() => mover(i, { opcion: o.id }, `Disautonomía ${o.corto.toLowerCase()}`)}>⚡ {o.corto}</button>)}
          </div>}
        </div>}
      </div>
    )
  }
  // Al plegar una medición fija, se borran sus tomas sin nada anotado.
  const plegar = (m: Momento | null) => {
    const vacias = xs.filter((x) => abierta && x.momento === abierta && !medidaConDatos(x))
    if (vacias.length) set({ constantes: xs.filter((x) => !vacias.includes(x)) })
    // Test de pie: al abrir, se elige el primer minuto sin anotar y ya no cambia solo mientras se escribe.
    if (m && subtomasDe(m).length > 1) {
      const libre = subtomasDe(m).find((sub) => { const i = indiceDe(m, sub); return i < 0 || !medidaConDatos(xs[i]) })
      setMinSel((s) => ({ ...s, [m]: libre ?? subtomasDe(m)[subtomasDe(m).length - 1]! }))
    }
    setAbierta(m)
  }
  const indiceDe = (k: Momento, sub: number | null) => xs.findIndex((x) => x.momento === k && (x.min_de_pie ?? null) === sub)
  /** Un campo con su casilla «No se puede medir»: marcada, se borra el valor y se oculta la casilla de número.
   *  La tensión tiene además «No la capta (muy baja)», que es un hallazgo y se resalta. */
  const campo = (x: Medida, i: number, c: CampoMedida, label: ReactNode, input: ReactNode, base?: Medida, clave?: string) => {
    // Glucosa y saturación: sin valor, salen como «No se puede medir» sin tener que marcarlo (0.31.0).
    const opcional = c === 'glucosa' || c === 'spo2'
    const ck = (clave ?? '') + c
    const porDefecto = opcional && x[c] == null && !conValor.has(ck)
    const no = (x.no_medible ?? []).includes(c) || porDefecto
    const noCapta = c === 'ta' && !!x.ta_no_capta
    const vacio: Medida = c === 'ta' ? { pas: null, pad: null } : { [c]: null }
    const sinEsta = (x.no_medible ?? []).filter((y) => y !== c)
    const anotar = () => {
      if (opcional) setConValor((s) => new Set(s).add(ck))
      if ((x.no_medible ?? []).includes(c) || noCapta) poner(i, { no_medible: sinEsta, ...(c === 'ta' ? { ta_no_capta: null } : {}) }, base)
    }
    return (
      <div className="field">
        <span>{label}</span>
        {noCapta ? <div className="medida-no medida-no-capta small">No la capta: tensión muy baja</div>
          : no ? <div className="medida-no small">No se puede medir</div> : input}
        {noCapta || no
          ? <button type="button" className="linkbtn small" onClick={anotar}>Anotar valor</button>
          : <div className="medida-botones">
              {c === 'ta' && <button type="button" className="linkbtn small" onClick={() => poner(i, { ...vacio, no_medible: sinEsta, ta_no_capta: true }, base)}>No la capta (muy baja)</button>}
              <button type="button" className="linkbtn small" onClick={() => { if (opcional) setConValor((s) => { const n = new Set(s); n.delete(ck); return n }); poner(i, { ...vacio, no_medible: opcional ? sinEsta : [...sinEsta, c], ...(c === 'ta' ? { ta_no_capta: null } : {}) }, base) }}>No se puede medir</button>
            </div>}
      </div>
    )
  }
  /** Cambio de hidratación de una toma. Al elegir el rescate se pone la hora de tomarlos (ahora, o la de la toma);
   *  al quitarlo se borran sus datos. */
  const hidratar = (x: Medida, k: Hidratacion | null): Medida => (k === 'rescate'
    ? { hidratacion: k, rescate_hora: x.rescate_hora ?? (date === todayStr() ? nowHM() : x.hora ?? null) }
    : { hidratacion: k, rescate_hora: null, rescate_tipos: null })
  /** Tomas del mismo rescate (misma hora de tomarlos), por hora. */
  const delRescate = (h: string) => xs.map((x, n) => ({ x, n })).filter(({ x }) => x.hidratacion === 'rescate' && x.rescate_hora === h)
    .sort((a, b) => (a.x.hora ?? '').localeCompare(b.x.hora ?? ''))
  /** Datos del rescate: se cambian a la vez en todas las tomas de ese rescate. */
  const ponerRescate = (x: Medida, i: number, patch: Medida, base?: Medida) => {
    if (i < 0 || !x.rescate_hora) return poner(i, patch, base)
    const mismas = new Set(delRescate(x.rescate_hora).map(({ n }) => n))
    set({ constantes: xs.map((y, n) => (n === i || mismas.has(n) ? { ...y, ...patch } : y)) })
  }
  /** Toma de respuesta al rescate a los n minutos de tomarlos: esporádica con la misma posición, tipos y datos del rescate. */
  const respuesta = (x: Medida, n: number) => {
    if (!x.rescate_hora) return
    const t: Medida = { hora: sumarMin(x.rescate_hora, n), tipos: x.tipos ?? (x.tipo ? [x.tipo] : null), posicion: x.posicion ?? null, cuando: x.cuando ?? null,
      hidratacion: 'rescate', rescate_hora: x.rescate_hora, rescate_tipos: x.rescate_tipos ?? null }
    setEspAbierta(xs.length)
    set({ constantes: [...xs, t] })
  }
  const rescate = (x: Medida, i: number, base?: Medida) => {
    const d = minTrasRescate(x)
    const serie = x.rescate_hora ? delRescate(x.rescate_hora) : []
    const ta = (y: Medida) => [y.pas != null || y.pad != null ? `${y.pas ?? '—'}/${y.pad ?? '—'}` : y.ta_no_capta ? 'no capta' : '', y.fc != null ? `FC ${y.fc}` : ''].filter(Boolean).join(' · ')
    const antes = serie.filter(({ x: y }) => (minTrasRescate(y) ?? 0) < 0)
    const despues = serie.filter(({ x: y }) => (minTrasRescate(y) ?? -1) >= 0)
    return (
      <div className="medida-rescate small">
        <label className="row" style={{ gap: '.4rem' }}>
          <span className="muted">Los tomé a las</span>
          <input type="time" aria-label="Hora a la que tomé los hidroelectrolíticos" style={{ width: '7.5rem' }} value={x.rescate_hora ?? ''} onChange={(e) => ponerRescate(x, i, { rescate_hora: e.target.value || null }, base)} />
        </label>
        <div className="chips" role="group" aria-label="Qué tomé · puedes marcar los dos">
          {RESCATE_TIPOS.map(([k, l]) => {
            const on = (x.rescate_tipos ?? []).includes(k)
            const nuevos = on ? (x.rescate_tipos ?? []).filter((y) => y !== k) : [...(x.rescate_tipos ?? []), k]
            return <button type="button" key={k} className={'chip ' + (on ? 'on' : '')} aria-pressed={on} onClick={() => ponerRescate(x, i, { rescate_tipos: nuevos.length ? nuevos : null }, base)}>{l}</button>
          })}
        </div>
        {d != null && <div>{d < 0 ? <>Esta toma es <b>de antes de tomarlos</b>.</> : <>Medida <b>a los {d} min</b> de tomarlos.</>}</div>}
        {serie.length > 0 && (antes.length + despues.length > 1 || despues.length > 0) && <div className="rescate-serie">
          {antes.map(({ x: y, n }) => <span key={n}><b>{y.hora}</b> {ta(y) || 'sin datos'} → </span>)}
          <span>💧 <b>{x.rescate_hora}</b></span>
          {despues.map(({ x: y, n }) => <span key={n}> → <span className="muted">{minTrasRescate(y)}′</span> {ta(y) || 'sin datos'}</span>)}
        </div>}
        {i >= 0 && x.rescate_hora && <div className="row" style={{ gap: '.4rem', flexWrap: 'wrap' }}>
          {RESCATE_MIN.map((n) => {
            const ya = serie.some(({ x: y }) => minTrasRescate(y) === n)
            return <button type="button" key={n} className="btn sm secondary" disabled={ya} onClick={() => respuesta(x, n)}>{ya ? `✓ Toma a los ${n} min` : `+ Toma a los ${n} min`}</button>
          })}
        </div>}
        <div className="muted">Toma la tensión antes de tomarlos, y tómalos tumbada o recostada (los de 500 ml, a sorbos). Si no remonta en 30 min o pierdes el conocimiento, pide ayuda médica.</div>
      </div>
    )
  }
  // La clave de una medición fija no cambia al crearse su toma (antes pasaba de «nueva» al índice y el formulario se
  // volvía a montar: se perdía el foco y lo que se seguía tecleando, la hora incluida).
  // Desde la 0.31.0: los mismos datos de siempre, en bloques separados con icono; las constantes en recuadros grandes.
  // La glucosa y la saturación salen como «No se puede medir» mientras no se anote un valor (no hay que marcarlo cada día).
  const formulario = (x: Medida, i: number, base?: Medida, titulo?: string) => {
    const avisos = avisosMedida(x)
    const tipos = tiposDe(x)
    const clave = base ? `fija-${base.momento}-${base.min_de_pie ?? ''}` : 'esp-' + i
    const esEsporadica = !base && !x.momento
    const bloque = (icono: string, etiqueta: ReactNode, hijos: ReactNode, extra = '') => (
      <div className={'toma-bloque ' + extra}>
        <div className="toma-eje"><span className="toma-icono" aria-hidden="true">{icono}</span>{etiqueta}</div>
        {hijos}
      </div>
    )
    return (
      <div className={'medida toma' + (base ? ' medida-fija-form' : '')} key={clave}>
        {titulo && <div className="medida-sub">{titulo}</div>}
        <div className="toma-cab">
          <label className="toma-hora">
            <span className="toma-icono" aria-hidden="true">🕐</span>
            <input type="time" aria-label="Hora de la toma" value={x.hora ?? ''} onChange={(e) => poner(i, { hora: e.target.value || null }, base)} />
          </label>
          {i >= 0 && <button type="button" className="linkbtn small" onClick={() => quitar(i)}>{base ? 'Borrar esta toma' : 'Quitar'}</button>}
        </div>
        {i < 0 && date === todayStr() && <div className="muted small">La hora se pone sola al anotar el primer dato.</div>}
        {i >= 0 && medidaConDatos(x) && cambiarMomento(x, i, clave)}

        <div className="toma-constantes">
          <div className="toma-tile">
            {campo(x, i, 'fc', <><span aria-hidden="true">❤️</span> Pulso</>, <input type="number" inputMode="numeric" min={20} max={250} aria-label="Frecuencia cardíaca" placeholder="lpm" value={x.fc ?? ''} onChange={(e) => poner(i, { fc: num(e.target.value) }, base)} />, base)}
          </div>
          <div className="toma-tile toma-tile-ta">
            {campo(x, i, 'ta', <><span aria-hidden="true">🩺</span> Tensión · mmHg</>, (
              <div className="medida-ta">
                <input type="number" inputMode="numeric" min={40} max={250} aria-label="Tensión sistólica (alta)" placeholder="Alta" value={x.pas ?? ''} onChange={(e) => poner(i, { pas: num(e.target.value) }, base)} />
                <span aria-hidden="true">/</span>
                <input type="number" inputMode="numeric" min={20} max={150} aria-label="Tensión diastólica (baja)" placeholder="Baja" value={x.pad ?? ''} onChange={(e) => poner(i, { pad: num(e.target.value) }, base)} />
              </div>
            ), base)}
          </div>
          <div className="toma-tile toma-tile-peq">
            {campo(x, i, 'glucosa', <><span aria-hidden="true">🩸</span> Glucosa</>, <input type="number" inputMode="numeric" min={20} max={600} aria-label="Glucosa" placeholder="mg/dl" value={x.glucosa ?? ''} onChange={(e) => poner(i, { glucosa: num(e.target.value) }, base)} />, base, clave)}
          </div>
          <div className="toma-tile toma-tile-peq">
            {campo(x, i, 'spo2', <><span aria-hidden="true">🫁</span> Sat. O₂</>, <input type="number" inputMode="numeric" min={50} max={100} aria-label="Saturación de oxígeno" placeholder="%" value={x.spo2 ?? ''} onChange={(e) => poner(i, { spo2: num(e.target.value) }, base)} />, base, clave)}
          </div>
        </div>
        {avisos.length > 0 && <div className="medida-avisos">{avisos.map((a) => <span key={a} className="medida-aviso">{a}</span>)}</div>}

        {bloque('🏷️', <>Tipo de medición <span className="medida-pista">· puedes marcar más de uno</span></>,
          <div className="chips" role="group" aria-label="Tipo de medición">
            {TIPOS_MEDIDA.map(([k, l]) => <button type="button" key={k} className={'chip ' + (tipos.includes(k) ? 'on' : '')} aria-pressed={tipos.includes(k)} onClick={() => poner(i, alternarTipo(x, k), base)}>{ICONO_TIPO[k]} {l}</button>)}
          </div>)}
        {tipos.includes('postprandial') && bloque('🍽️', 'Tiempo desde que terminé de comer',
          <div className="chips" role="group" aria-label="Tiempo desde que terminé de comer">
            {MIN_COMIDA.map((n) => <button type="button" key={n} className={'chip ' + (x.min_comida === n ? 'on' : '')} aria-pressed={x.min_comida === n} onClick={() => poner(i, { min_comida: x.min_comida === n ? null : n }, base)}>{etiquetaMinComida(n)}</button>)}
          </div>)}
        {esEsporadica && envio && (() => {
          const epi = episodioDeToma(d, x)
          const nom = envio.ops.find((o) => o.id === x.episodio_de?.opcion)?.corto.toLowerCase()
          return bloque('⚡', <>Disautonomía <span className="medida-pista">· se envía a la hoja Episodio</span></>, <>
            <div className="chips" role="group" aria-label="Enviar a Episodio como disautonomía">
              {envio.ops.map((o) => { const on = x.episodio_de?.opcion === o.id; return <button type="button" key={o.id} className={'chip ' + (on ? 'on' : '')} aria-pressed={on} onClick={() => enviar(i, o.id)}>{o.corto}</button> })}
            </div>
            {x.episodio_de && <div className="medida-enviada small">
              ✓ Enviada a <b>Episodio</b> como disautonomía {nom}{x.hora ? ` de las ${x.hora}` : ''}.
              {epi && (epi.gravedad == null ? ' Falta la intensidad y qué hiciste.' : ` Intensidad ${epi.gravedad}/10.`)}
              {irAEpisodio && <> <button type="button" className="linkbtn small" onClick={irAEpisodio}>Completar el episodio →</button></>}
            </div>}
          </>)
        })()}
        {bloque('🧍', 'Posición',
          <div className="chips toma-iconos" role="group" aria-label="Posición al medir">
            {POSICIONES.map(([k, l]) => <button type="button" key={k} className={'chip ' + (x.posicion === k ? 'on' : '')} aria-pressed={x.posicion === k} onClick={() => poner(i, { posicion: x.posicion === k ? null : k }, base)}><span className="chip-icono" aria-hidden="true">{ICONO_POSICION[k]}</span>{l}</button>)}
          </div>)}
        {esMomentoTest(x.momento) && bloque('💭', '¿Qué notas ahora?',
          <div className="chips" role="group" aria-label="Qué notas al medir">
            {SINTOMAS_TEST.map((n) => {
              const on = (x.sintomas ?? []).includes(n)
              const nuevos = on ? (x.sintomas ?? []).filter((y) => y !== n) : n === 'Nada' ? ['Nada'] : [...(x.sintomas ?? []).filter((y) => y !== 'Nada'), n]
              return <button type="button" key={n} className={'chip ' + (on ? 'on' : '')} aria-pressed={on} onClick={() => poner(i, { sintomas: nuevos.length ? nuevos : null }, base)}>{n}</button>
            })}
          </div>)}
        {esEsporadica && bloque('🕰️', 'Momento del día',
          <div className="chips" role="group" aria-label="Momento del día de esta toma">
            {MOMENTOS.filter(([k]) => MOMENTOS_DIA.includes(k)).map(([k, l]) => <button type="button" key={k} className={'chip ' + (x.cuando === k ? 'on' : '')} aria-pressed={x.cuando === k} onClick={() => poner(i, { cuando: x.cuando === k ? null : k })}>{l}</button>)}
          </div>)}
        {bloque('💧', 'Hidratación', <>
          <div className="chips toma-iconos" role="group" aria-label="Hidratación antes de medir">
            {HIDRATACIONES.map(([k, l]) => <button type="button" key={k} className={'chip ' + (x.hidratacion === k ? 'on' : '')} aria-pressed={x.hidratacion === k} onClick={() => poner(i, hidratar(x, x.hidratacion === k ? null : k), base)}><span className="chip-icono" aria-hidden="true">{ICONO_HIDRA[k]}</span>{l}</button>)}
          </div>
          {x.hidratacion === 'rescate' && rescate(x, i, base)}
        </>)}
        {x.taquicardia && <div className="small toma-bloque">❤️ <b>Sentí taquicardia</b>{x.fc_de_reloj ? <span className="muted"> · pulso puesto por el reloj</span> : x.fc == null ? <span className="muted"> · el pulso del reloj se pondrá solo cuando llegue</span> : null}</div>}
        {x.de_reloj && <div className="muted small toma-bloque">⌚ {x.pas != null ? 'Tensión' : 'Pulso'} del reloj de las {x.de_reloj}.</div>}
        {x.de_oura && <div className="muted small toma-bloque">💍 Empezó como pulso alto del anillo Oura.</div>}
        {bloque('📝', 'Notas de esta toma',
          <textarea className="toma-nota" rows={2} aria-label="Notas de esta toma" placeholder="Qué estaba pasando, qué había comido y cuándo, cómo me encontraba…" value={x.nota ?? ''} onChange={(e) => poner(i, { nota: e.target.value || null }, base)} />)}
      </div>
    )
  }
  // Tensiones del reloj que aún no están en ninguna toma (ni guardadas desde aquí ni tecleadas a mano a la misma hora con la misma cifra).
  const minDe = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5))
  const yaEsta = (t: TaReloj) => xs.some((x) => x.de_reloj === t.hora || (x.hora && x.pas === t.pas && x.pad === t.pad && Math.abs(minDe(x.hora) - minDe(t.hora)) <= 5))
  // En la hoja del día (sin el test), las tensiones del rato de cada test de pie se quedan en la hoja POTS;
  // y en la tarjeta de un test, las del rato del otro test se quedan en la suya.
  const enRato = (ini: string | null | undefined, t: TaReloj) => !!ini && minDe(t.hora) >= minDe(ini) - 20 && minDe(t.hora) <= minDe(ini) + 15
  const otroIni = S.campo === 'test_pie' ? d.test_pie_tarde?.inicio : d.test_pie?.inicio
  const deReloj = reloj.filter((t) => !yaEsta(t) && (conTest
    ? !enRato(otroIni, t)
    : !enRato(d.test_pie?.inicio, t) && !enRato(d.test_pie_tarde?.inicio, t)))
  /** Guarda la tensión del reloj en una medición fija (k, sub) o, sin k, como esporádica. Si la fija ya tenía toma, se completa. */
  const asignarReloj = (t: TaReloj, k: Momento | null, sub: number | null) => {
    const datos: Medida = { pas: t.pas, pad: t.pad, de_reloj: t.hora, ...(t.fc != null ? { fc: t.fc } : {}) }
    // Como esporádica: se guarda y se despliega para añadir qué pasó (tipo, posición, notas…).
    if (!k) { setEspAbierta(xs.length); return set({ constantes: [...xs, { hora: t.hora, ...datos }] }) }
    const i = indiceDe(k, sub)
    // Momento que ya tiene tensión: esporádica de ese momento (no pisa la toma que ya está).
    if (i >= 0 && (xs[i].pas != null || xs[i].pad != null || xs[i].ta_no_capta)) {
      setEspAbierta(xs.length)
      return set({ constantes: [...xs, { hora: t.hora, ...datos, cuando: k, tipos: porDefectoMomento(k, null).tipos }] })
    }
    if (i >= 0) return set({ constantes: xs.map((x, n) => (n === i ? { ...x, ...datos, fc: x.fc ?? datos.fc ?? null, hora: x.hora ?? t.hora } : x)) })
    set({ constantes: [...xs, { ...porDefectoMomento(k, sub), hora: t.hora, ...datos }] })
  }
  /** Tensión del reloj de una disautonomía (aleatoria, nocturna o postprandial): se guarda como esporádica «Durante el episodio».
   *  Si ya hay un episodio de ese tipo a 3 horas o menos, la toma se suma a él (una serie de tomas = un episodio);
   *  si no, se crea el episodio a la hora de la toma, igual que con «¿Es una disautonomía?» de las esporádicas. */
  const relojAEpisodio = (t: TaReloj, opcion: string) => set((a) => {
    if (!envio) return {}
    const lista = a.constantes ?? []
    const post = /postprand/i.test(envio.ops.find((o) => o.id === opcion)?.nombre ?? '')
    const toma: Medida = { hora: t.hora, pas: t.pas, pad: t.pad, de_reloj: t.hora, ...(t.fc != null ? { fc: t.fc } : {}), tipos: post ? ['episodio', 'postprandial'] : ['episodio'] }
    const cerca = episodiosOpcion(a.det?.[envio.grupo.id]?.[opcion]).some((e) => e.hora && Math.abs(minDe(e.hora) - minDe(t.hora)) <= 180)
    if (cerca) return { constantes: [...lista, toma] }
    return enviarAEpisodio({ ...a, constantes: [...lista, toma] }, lista.length, { grupo: envio.grupo.id, opcion }, post)
  })
  // Momentos que se ofrecen para una tensión del reloj: todos los de la hoja. Los que ya tienen tensión la guardan como esporádica.
  const destinos = MOMS.flatMap(([k, l]) => subtomasDe(k).map((sub) => {
    const i = indiceDe(k, sub)
    const x = i >= 0 ? xs[i] : undefined
    return { k, sub, l: sub ? `${l} ${sub}′` : l, libre: !x || (x.pas == null && x.pad == null && !x.ta_no_capta) }
  }))
  // En el test, cada minuto es una toma: solo los huecos libres. En el día, cualquier momento.
  const opciones = conTest ? destinos.filter((h) => h.libre) : destinos
  const huecos = destinos.filter((h) => h.libre)
  // Momento que se sugiere para cada tensión del reloj, por la hora y en orden: la primera de la mañana va a «Al levantarme»,
  // las siguientes a «Poslevantarme» 5′ y 10′; después, por franjas. Es solo una sugerencia: se puede elegir otro.
  // Antes de las 5:00 (madrugada) no se sugiere ninguna fija: se ofrece como esporádica.
  const FRANJAS: [number, Momento[]][] = [[5 * 60, []], [10 * 60, ['levantarme', 'poslevantarme', 'antes_desayunar', 'despues_desayunar']], [12 * 60 + 30, ['despues_desayunar', 'media_manana']], [14 * 60 + 30, ['antes_comer']], [16 * 60 + 30, ['despues_comer']], [20 * 60, ['media_tarde']], [21 * 60, ['antes_cenar']], [22 * 60 + 30, ['despues_cenar']], [24 * 60, ['antes_cama']]]
  const sugerida = new Map<string, (typeof huecos)[number]>()
  {
    const libres = [...huecos]
    // Minuto de pie para una tensión del test (0.28.1): van en orden, una toma posterior nunca coge un minuto anterior,
    // y se dejan minutos para las tomas que aún quedan del rato. Dentro de eso, el minuto más cercano a lo que llevaba de pie.
    // (Antes se elegía solo por cercanía y, como el reloj guarda la hora al terminar de medir, la de 5′ salía como 10′ y al revés.)
    const elegirMinuto = (k: Momento, ult: number, quedan: number, mPie: number | null) => {
      const cands = libres.map((h, n) => ({ h, n })).filter(({ h }) => h.k === k && (h.sub ?? 0) > ult)
        .sort((a, b) => (a.h.sub ?? 0) - (b.h.sub ?? 0))
      if (!cands.length) return -1
      const max = cands.length - Math.min(Math.max(quedan, 1), cands.length)
      const posibles = cands.slice(0, max + 1)
      if (mPie == null) return posibles[0].n
      return [...posibles].sort((a, b) => Math.abs((a.h.sub ?? 0) - mPie) - Math.abs((b.h.sub ?? 0) - mPie))[0].n
    }
    // Hora de «Al levantarme» (la ya guardada o la sugerida) para elegir «Poslevantarme» 5′ o 10′ según los minutos pasados.
    const lev = xs.find((x) => x.momento === 'levantarme' && x.hora)?.hora
    let tLev: number | null = lev ? minDe(lev) : null
    let ultPie = 0
    const ordenadas = [...deReloj].sort((p, q) => p.hora.localeCompare(q.hora))
    ordenadas.forEach((t, j) => {
      const tm = minDe(t.hora)
      const franja = FRANJAS.find(([fin]) => tm < fin)?.[1] ?? []
      let n = libres.findIndex((h) => franja.includes(h.k))
      if (n >= 0 && libres[n].k === 'poslevantarme') {
        // Tensiones que quedan en el rato del test (hasta 30 min después de «Al levantarme»), contando esta.
        const quedan = ordenadas.slice(j).filter((o) => minDe(o.hora) < 10 * 60 && (tLev == null || minDe(o.hora) - tLev <= 30)).length
        n = elegirMinuto('poslevantarme', ultPie, quedan, tLev != null ? tm - tLev : null)
      }
      if (n >= 0) {
        if (libres[n].k === 'levantarme') tLev = tm
        if (libres[n].k === 'poslevantarme') ultPie = libres[n].sub ?? 0
        sugerida.set(t.hora, libres[n]); libres.splice(n, 1)
      }
    })
    // Test de la tarde: en su rato, la tensión de antes de ponerse de pie va a «Tarde · tumbada» y las de después,
    // al minuto de pie libre más cercano.
    const iniT = d.test_pie_tarde?.inicio
    if (S.campo === 'test_pie_tarde' && iniT) {
      const i0 = minDe(iniT)
      const delRato = [...deReloj].sort((p, q) => p.hora.localeCompare(q.hora)).filter((t) => enRato(iniT, t) && !sugerida.has(t.hora))
      let ultT = 0
      delRato.forEach((t, j) => {
        const m = minDe(t.hora) - i0
        const n = m <= 0
          ? libres.findIndex((h) => h.k === 'tarde_tumbada')
          : elegirMinuto('tarde_de_pie', ultT, delRato.slice(j).filter((o) => minDe(o.hora) - i0 > 0).length, m)
        if (n >= 0) {
          if (libres[n].k === 'tarde_de_pie') ultT = libres[n].sub ?? 0
          sugerida.set(t.hora, libres[n]); libres.splice(n, 1)
        }
      })
    }
  }
  // Sin esporádicas (hoja POTS), solo las tensiones del reloj que encajan en una de sus fijas.
  const deRelojVer = conEsporadicas ? deReloj : deReloj.filter((t) => sugerida.has(t.hora))
  // Esporádicas: se enseñan de la más reciente a la más antigua; se guardan en el orden en que se anotan.
  // Las de «Siento taquicardia» van en la hoja FC del día.
  type Fila = { hora: string; x: Medida; i: number }
  const orden: Fila[] = xs.map((x, i) => ({ hora: x.hora ?? '', x, i })).filter(({ x }) => !x.momento && !x.taquicardia && !(x.cuando && MOMS.some(([k]) => k === x.cuando)))
    .sort((p, q) => q.hora.localeCompare(p.hora))
  // Tomas de más de un momento fijo (esporádicas con `cuando`, desde la 0.30.2): salen dentro de su momento, no entre las esporádicas.
  const extrasDe = (k: Momento) => xs.map((x, i) => ({ x, i })).filter(({ x }) => !x.momento && !x.taquicardia && x.cuando === k)
    .sort((p, q) => (p.x.hora ?? '').localeCompare(q.x.hora ?? ''))

  const tarjetaReloj = (t: TaReloj) => {
    const avisosT = avisosMedida({ pas: t.pas, pad: t.pad, fc: t.fc })
    const sug = sugerida.get(t.hora)
    const otra = otraDe === t.hora
    return (
      <div className="medida medida-oura medida-reloj" key={'reloj-' + t.hora}>
        <div className="row between">
          <span className="small"><span className="muted">Hora</span> <b>{t.hora}</b></span>
          <span className="tag">Reloj · automático</span>
        </div>
        <div className="medida-oura-fc">Tensión arterial <b>{t.pas}/{t.pad} mmHg</b>{t.fc != null && <> · pulso <b>{t.fc} lpm</b></>}</div>
        {avisosT.length > 0 && <div className="medida-avisos">{avisosT.map((v) => <span key={v} className="medida-aviso">{v}</span>)}</div>}
        <div className="row" style={{ gap: '.5rem', flexWrap: 'wrap', marginTop: '.3rem' }}>
          {sug && <button type="button" className="btn sm" onClick={() => asignarReloj(t, sug.k, sug.sub)}>Guardar en «{sug.l}»</button>}
          <button type="button" className={'btn sm' + (sug ? ' secondary' : '')} onClick={() => asignarReloj(t, null, null)}>Guardar como esporádica</button>
          <button type="button" className="linkbtn small" aria-expanded={otra} onClick={() => setOtraDe(otra ? null : t.hora)}>{sug ? 'Es otro momento' : 'Elegir el momento'} {otra ? '▴' : '▾'}</button>
        </div>
        {conEsporadicas && envio && <div className="row" style={{ gap: '.4rem', flexWrap: 'wrap', alignItems: 'center', marginTop: '.4rem' }}>
          <span className="small muted">¿Es una disautonomía?</span>
          {envio.ops.map((o) => <button type="button" key={o.id} className="chip" onClick={() => relojAEpisodio(t, o.id)}>⚡ {o.corto}</button>)}
        </div>}
        {otra && !conTest && opciones.some((h) => !h.libre) && <p className="small muted" style={{ margin: '.3rem 0 0' }}>«+»: ese momento ya tiene toma; esta se guarda como otra toma dentro de ese momento.</p>}
        {otra && <div className="chips" role="group" aria-label="Guardar la tensión del reloj en" style={{ marginTop: '.3rem' }}>
          {opciones.map((h) => <button type="button" key={h.k + (h.sub ?? '')} className="chip" title={h.libre ? undefined : 'Ya tiene toma: se guarda como otra toma de este momento'} onClick={() => { setOtraDe(null); asignarReloj(t, h.k, h.sub) }}>{h.l}{h.libre ? '' : ' +'}</button>)}
          <button type="button" className="chip" onClick={() => { setOtraDe(null); asignarReloj(t, null, null) }}>Esporádica</button>
        </div>}
      </div>
    )
  }
  const resumenDe = (x: Medida) => [
    x.fc != null && `FC ${x.fc}`,
    x.pas != null || x.pad != null ? `TA ${x.pas ?? '—'}/${x.pad ?? '—'}` : x.ta_no_capta && 'TA no la capta',
    x.glucosa != null && `Glu ${x.glucosa}`,
    x.spo2 != null && `Sat ${x.spo2} %`,
  ].filter(Boolean).join(' · ') || 'Anotada'
  const fijas = MOMS.map(([k, l]) => {
    const subs = subtomasDe(k).map((sub) => { const i = indiceDe(k, sub); return { sub, i, x: i >= 0 ? xs[i] : undefined } })
    const con = subs.filter((s) => s.x && medidaConDatos(s.x))
    return { k, l, subs, con, hecha: con.length === subs.length }
  })
  const hechas = fijas.filter((f) => f.hecha).length
  const esporadicas = orden.length

  return (
    <div className="card sint-grupo">
      <div className="row between">
        <h3 style={{ margin: 0 }}>{titulo}</h3>
        <span className="muted small">{hechas} de {MOMS.length} fijas</span>
      </div>
      <p className="muted small" style={{ margin: '.2rem 0 .3rem' }}>{intro ?? 'Frecuencia cardíaca, tensión arterial, glucosa y saturación. Toca un momento para rellenarlo.'}</p>
      {movida && <div className="notice small row between" role="status">✓ {movida} <button type="button" className="linkbtn small" onClick={() => setMovida(null)}>Cerrar</button></div>}
      {conTest && <TestDePie modo="banner" tumbada={etiquetaMomento(S.tumbada)} inicio={tp.inicio ?? null} sentadaMin={tp.sentada?.min ?? null} hoy={date === todayStr()} reiniciar={(h) => ponerTest({ ...tp, inicio: h, sentada: null })} />}
      {deRelojVer.length > 0 && (
        <div className="reloj-pendientes">
          <div className="medida-eje small"><b>⌚ Del reloj</b> <span className="muted">· comprueba el momento y guárdala con un toque</span></div>
          {[...deRelojVer].sort((p, q) => p.hora.localeCompare(q.hora)).map(tarjetaReloj)}
        </div>
      )}
      <div className="fijas">
        {fijas.map(({ k, l, subs, con, hecha }) => {
          const abiertaEsta = abierta === k
          const extras = extrasDe(k)
          const av = [...con.map((s) => s.x!), ...extras.map((e) => e.x)].flatMap((x) => avisosMedida(x))
          return (
            <div key={k} className={'fija' + (hecha ? ' hecha' : con.length ? ' a-medias' : '') + (abiertaEsta ? ' abierta' : '')}>
              <button type="button" className="fija-cab" aria-expanded={abiertaEsta} onClick={() => plegar(abiertaEsta ? null : k)}>
                <span className="fija-marca" aria-hidden="true">{hecha ? '✓' : con.length ? `${con.length}/${subs.length}` : ''}</span>
                <span className="fija-nombre">{l}</span>
                <span className="fija-resumen small">
                  {con.length ? con.map((s, n) => (
                    <span key={n} className="fija-linea">{s.sub ? <span className="muted">{s.sub}′ </span> : null}{s.x!.hora && <b>{s.x!.hora}</b>} {resumenDe(s.x!)}</span>
                  )) : !extras.length && <span className="muted">Sin registrar</span>}
                  {extras.map(({ x, i }) => (
                    <span key={'extra-' + i} className="fija-linea"><span className="muted">{x.episodio_de ? '⚡' : x.de_reloj ? '⌚' : '+'} </span>{x.hora && <b>{x.hora}</b>} {resumenDe(x)}</span>
                  ))}
                  {av.length > 0 && <span className="fija-aviso" title={av.join(' · ')}> ⚠</span>}
                </span>
                <span className="fija-flecha" aria-hidden="true">{abiertaEsta ? '▴' : '▾'}</span>
              </button>
              {abiertaEsta && <>
                {k === S.dePie && <TestDePie modo="ficha" tumbada={etiquetaMomento(S.tumbada)} inicio={tp.inicio ?? null} sentadaMin={tp.sentada?.min ?? null} hoy={date === todayStr()} reiniciar={(h) => ponerTest({ ...tp, inicio: h, sentada: null })} />}
                {subs.length > 1 ? (() => {
                  // Test de pie: una toma cada vez (el minuto se elige al abrir, en `plegar`).
                  const elegido = minSel[k] ?? subs[0].sub
                  const actual = subs.find((s) => s.sub === elegido) ?? subs[0]
                  return <>
                    <div className="minutos" role="tablist" aria-label="Minuto de pie">
                      {subs.map((s) => {
                        const ok = !!s.x && medidaConDatos(s.x)
                        return <button type="button" role="tab" key={s.sub} aria-selected={s.sub === actual.sub} className={'minuto' + (s.sub === actual.sub ? ' on' : '') + (ok ? ' ok' : '')} onClick={() => setMinSel((m) => ({ ...m, [k]: s.sub! }))}>
                          <b>{s.sub}′</b>
                          <span className="minuto-dato">{ok ? [s.x!.fc != null && s.x!.fc, s.x!.pas != null && `${s.x!.pas}/${s.x!.pad ?? '—'}`].filter(Boolean).join(' · ') || '✓' : '—'}</span>
                        </button>
                      })}
                    </div>
                    {formulario(actual.x ?? porDefectoMomento(k, actual.sub), actual.i, porDefectoMomento(k, actual.sub), `A los ${actual.sub} minutos de pie`)}
                  </>
                })() : subs.map(({ sub, i, x }) => formulario(x ?? porDefectoMomento(k, sub), i, porDefectoMomento(k, sub), undefined))}
                {extras.map(({ x, i }) => formulario(x, i, undefined, `Otra toma · ${x.hora ?? 'sin hora'}`))}
                <button type="button" className="linkbtn small" style={{ margin: '.2rem .6rem .5rem' }} onClick={() => plegar(null)}>Plegar ▴</button>
              </>}
            </div>
          )
        })}
      </div>

      {conEsporadicas && <>
      <div className="row between" style={{ marginTop: '1rem' }}>
        <h4 style={{ margin: 0 }}>Esporádicas</h4>
        <div className="row" style={{ gap: '.4rem' }}>
          <button type="button" className="btn sm" onClick={nueva}>+ Registrar</button>
        </div>
      </div>
      {esporadicas === 0 && <p className="muted small" style={{ marginBottom: 0 }}>Para tomas fuera de las fijas: durante un episodio, después de un esfuerzo… Cada una lleva su hora.</p>}
      {orden.map(({ x, i }) => {
        const abiertaE = espAbierta === i
        const avE = avisosMedida(x)
        return (
          <div key={'esp-' + i} className={'fija esporadica' + (abiertaE ? ' abierta' : '')}>
            <button type="button" className="fija-cab" aria-expanded={abiertaE} onClick={() => setEspAbierta(abiertaE ? null : i)}>
              <span className="fija-marca" aria-hidden="true">{x.episodio_de ? '⚡' : x.taquicardia ? '❤️' : x.de_reloj ? '⌚' : ''}</span>
              <span className="fija-nombre">{x.hora ?? 'Sin hora'}{x.cuando && <span className="muted small"> · {MOMENTOS.find(([k]) => k === x.cuando)?.[1]}</span>}{x.episodio_de && envio && <span className="muted small"> · disautonomía {envio.ops.find((o) => o.id === x.episodio_de!.opcion)?.corto.toLowerCase()}</span>}</span>
              <span className="fija-resumen small">{resumenDe(x)}{avE.length > 0 && <span className="fija-aviso"> ⚠</span>}</span>
              <span className="fija-flecha" aria-hidden="true">{abiertaE ? '▴' : '▾'}</span>
            </button>
            {abiertaE && <>
              {formulario(x, i)}
              <button type="button" className="linkbtn small" style={{ margin: '.2rem .6rem .5rem' }} onClick={() => setEspAbierta(null)}>Plegar ▴</button>
            </>}
          </div>
        )
      })}
      </>}
    </div>
  )
}
