import { addDays, diffDays, weekStart } from '../../lib/dates'
import { infoDia, type Mapa, type Modelo } from '../ciclo/logica'
import { cuboDesdeSignos, type Episodio, type Grupo, type SintDia } from '../sintomas/logica'

/** Un síntoma puntuado: se guarda con su nombre, para que cambiar la lista no cambie los días de antes. */
export type Punto = { n: string; v: number }
export type SamaDia = {
  descansada?: boolean | null
  cubo?: Punto[] | null
  /** Síntomas del cubo cuyo valor viene de Signos y síntomas (0.54.0); los demás se puntuaron a mano. */
  auto?: string[] | null
  /** Estrés del día, de 1 a 5. */
  estres?: number | null
  /** Señales del día (ids de `SENALES`). */
  senales?: string[] | null
  nuevo?: string | null
  linea?: string | null
}
/** Revisión de la semana; se guarda en su lunes. */
export type SamaSemana = { frase?: string | null; sintoma_nuevo?: boolean | null; sin_alimento?: boolean | null }
/** `otros` (0.54.0): casillas de Signos y síntomas que se siguen además del cubo, con su intensidad; no suman al total. */
/** `cierre` (0.54.0): primer día que se cierra solo a las 12 de la noche; los anteriores no se tocan. */
export type SamaCfg = { sintomas?: string[]; otros?: { id: string; n: string }[]; cierre?: string }

/** Síntomas de partida; cada usuaria pone los suyos en sus ajustes. */
export const SINTOMAS_BASE = ['Náuseas', 'Dolor de barriga', 'Cara roja o sofoco']
export const sintomasDe = (c: SamaCfg | null) => (c?.sintomas?.length === 3 ? c.sintomas : SINTOMAS_BASE)
/** Síntomas con los que se puntúa un día: los suyos si ya está puntuado, y si no, los de los ajustes. */
export const sintomasDelDia = (d: SamaDia, c: SamaCfg | null) => (d.cubo?.length === 3 ? d.cubo.map((p) => p.n) : sintomasDe(c))
/** Cubo al día con Signos y síntomas (0.54.0): lo marcado allí con intensidad manda; si hay algo marcado, lo que no lo está
 *  cuenta 0; lo puntuado a mano en SAMA se respeta. Devuelve el cambio que hay que guardar, o `null` si ya está al día.
 *  `cerrado` (0.54.0): el día ya pasó las 12 de la noche; lo que no esté marcado cuenta 0 aunque no haya nada marcado,
 *  siempre que ese día se usara la app (`anotado`: algo anotado a mano en cualquier área; sin ese dato, en síntomas o en SAMA): un día sin abrirla no se
 *  inventa. Una casilla marcada sin intensidad no se convierte en 0: ese día queda sin puntuar. */
export function cuboAuto(d: SamaDia, sint: SintDia, grupos: Grupo[], c: SamaCfg | null, cerrado = false, anotado?: boolean): { cubo: Punto[] | null; auto: string[] | null } | null {
  const antes = d.auto ?? []
  const leido = cuboDesdeSignos(sint, grupos, sintomasDelDia(d, c))
  const usado = anotado ?? (Object.keys(sint).length > 0 || Object.keys(d).length > 0)
  const hay = leido.some((p) => p.de.length > 0 && p.v != null) || (cerrado && usado)
  if (!hay && !antes.length) return null
  const cubo: Punto[] = []
  const auto: string[] = []
  for (const p of leido) {
    const mano = antes.includes(p.n) ? null : d.cubo?.find((x) => x.n === p.n)?.v ?? null
    if (p.de.length > 0 && p.v != null) { cubo.push({ n: p.n, v: p.v }); auto.push(p.n) }
    else if (mano != null) cubo.push({ n: p.n, v: mano })
    else if (hay && p.enlazado && !p.de.length) { cubo.push({ n: p.n, v: 0 }); auto.push(p.n) }
  }
  const igual = JSON.stringify(cubo) === JSON.stringify(d.cubo ?? []) && JSON.stringify(auto) === JSON.stringify(antes)
  return igual ? null : { cubo: cubo.length ? cubo : null, auto: auto.length ? auto : null }
}

/** ¿Se cierra solo ese día? Ya pasó (es anterior a hoy) y no es anterior al primer día de cierre. */
export const diaCerrado = (day: string, hoy: string, c: SamaCfg | null) => !!c?.cierre && day < hoy && day >= c.cierre

/** `en`: opciones de los grupos de síntomas que dicen lo mismo, para no marcarlo dos veces. */
export const SENALES: { id: string; t: string; en: string[] }[] = [
  { id: 'granitos', t: 'Granitos que pican', en: ['granitos_que_pican'] },
  { id: 'marcas', t: 'Marcas al rascarme', en: ['dermografismo_marcas_al_rascar'] },
  { id: 'nariz', t: 'Nariz tapada', en: ['congestion_nasal'] },
  { id: 'garganta', t: 'Pastilla atravesada', en: ['disfagia'] },
  { id: 'olor', t: 'Perfume que molesta', en: [] },
  { id: 'sofocos', t: 'Sofocos', en: ['sofocos', 'sofoco', 'sofoco_o_calor'] },
  { id: 'cara_estalla', t: 'Cara roja, como si fuera a estallar de calor', en: ['rubor', 'rubor_o_enrojecimiento'] },
]

/** Total del cubo (sobre 30), solo con los tres síntomas puntuados. */
export const totalCubo = (d?: SamaDia | null): number | null => (d?.cubo?.length === 3 ? d.cubo.reduce((n, p) => n + p.v, 0) : null)
export type Dias = { [day: string]: SamaDia }
export const DIAS_SEMANA = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
export const diasDe = (lunes: string) => Array.from({ length: 7 }, (_, i) => addDays(lunes, i))
const mediaDe = (xs: (number | null)[]) => {
  const v = xs.filter((x): x is number => x != null)
  return { n: v.length, media: v.length ? v.reduce((a, b) => a + b, 0) / v.length : null }
}
export const mediaSemana = (dias: Dias, lunes: string) => mediaDe(diasDe(lunes).map((d) => totalCubo(dias[d])))
export const uno = (n: number) => n.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

/** La misma parte del ciclo anterior: cada día de la semana, con el día que le toca un ciclo antes. */
export function cicloAnterior(dias: Dias, lunes: string, mo: Modelo) {
  return mediaDe(diasDe(lunes).map((d) => {
    let i = mo.reglas.length - 1
    while (i >= 0 && mo.reglas[i].inicio > d) i--
    if (i < 1) return null
    const antes = addDays(mo.reglas[i - 1].inicio, diffDays(d, mo.reglas[i].inicio))
    return antes < mo.reglas[i].inicio ? totalCubo(dias[antes]) : null
  }))
}

/** Racha más larga de días seguidos con episodio que toca esta semana (puede venir de la anterior). */
export function rachaDias(conEpisodio: Set<string>, lunes: string): number {
  let mejor = 0
  for (const d of diasDe(lunes)) {
    if (!conEpisodio.has(d)) continue
    let n = 1
    while (conEpisodio.has(addDays(d, -n))) n++
    mejor = Math.max(mejor, n)
  }
  return mejor
}

export type Decision = { que: 'avanzar' | 'mantener' | 'retroceder' | null; porque: string }
/** Noches puntuadas que hacen falta en cada semana para compararlas. */
export const MIN_NOCHES = 4
/** Puntos de subida a partir de los que toca retroceder: regla práctica, no un corte validado. */
export const SUBIDA = 3
/** Decisión del domingo. Retroceder manda sobre Mantener, y Mantener sobre Avanzar. */
export function decidir(x: { media: number | null; noches: number; antes: number | null; nochesAntes: number; racha: number; sintomaNuevo: boolean; trasNuevo: boolean; antesDeRegla: boolean }): Decision {
  const comparable = x.noches >= MIN_NOCHES && x.nochesAntes >= MIN_NOCHES && x.media != null && x.antes != null
  const sube = comparable ? Math.round((x.media! - x.antes!) * 10) / 10 : null
  const retro = [
    sube != null && sube > SUBIDA && `La media sube ${uno(sube)} puntos.`,
    x.racha >= 3 && `${x.racha} días seguidos con episodio.`,
    x.sintomaNuevo && 'Ha aparecido un síntoma nuevo.',
  ].filter(Boolean)
  if (retro.length) return { que: 'retroceder', porque: retro.join(' ') + ' Reviso lo último que añadí.' }
  if (!comparable) {
    return { que: null, porque: x.noches < MIN_NOCHES
      ? `Hacen falta al menos ${MIN_NOCHES} noches puntuadas para decidir; esta semana hay ${x.noches}.`
      : 'Es la primera semana con datos suficientes: de momento, solo observar, sin cambiar nada.' }
  }
  const mant = [
    sube! > 0 && `La media sube ${uno(sube!)} puntos.`,
    x.trasNuevo && 'Hubo un episodio tras algo nuevo.',
    x.racha === 2 && 'Hubo dos días seguidos con episodio.',
    x.antesDeRegla && 'La regla está a 5 días o menos.',
  ].filter(Boolean)
  if (mant.length) return { que: 'mantener', porque: mant.join(' ') + ' Sigo igual y no añado nada.' }
  return { que: 'avanzar', porque: 'La media está igual o más baja y ningún episodio pasó de un día.' }
}
/** ¿Hubo un episodio el mismo día de algo nuevo o en los dos siguientes? */
export const trasAlgoNuevo = (dias: Dias, conEpisodio: Set<string>, lunes: string) =>
  diasDe(lunes).some((d) => conEpisodio.has(d) && [0, 1, 2].some((n) => !!dias[addDays(d, -n)]?.nuevo?.trim()))
export function antesDeRegla(mo: Modelo, m: Mapa, dia: string) {
  const i = infoDia(mo, m, dia)
  const faltan = i ? diffDays(i.ciclo.siguiente, dia) : null
  return faltan != null && faltan >= 1 && faltan <= 5
}
/** Número de semana desde la primera con el cubo puntuado. */
export function numeroSemana(dias: Dias, lunes: string): number | null {
  const primero = Object.keys(dias).filter((d) => totalCubo(dias[d]) != null).sort()[0]
  const n = primero ? diffDays(lunes, weekStart(primero)) / 7 + 1 : 0
  return n >= 1 ? n : null
}

// ---------- Patrón ----------
export const aMinutos = (h?: string | null) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(h ?? '')
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}
/** Un episodio con lo que hace falta para situarlo. `comidas`: minutos del día en que terminó cada toma (negativos, las de la víspera). */
export type Situado = { e: Episodio; min: number | null; diaCiclo: number | null; critica: boolean; comidas: number[]; nuevo: boolean }
export const PATRONES: { id: string; t: string; d: string; si: (x: Situado) => boolean }[] = [
  { id: 'digestivo', t: 'Digestivo', d: 'Hasta 4 horas después de comer',
    si: (x) => /postprandial|posprandial/i.test(x.e.nombre) || (x.min != null && x.comidas.some((c) => x.min! >= c && x.min! - c <= 240)) },
  { id: 'ciclo', t: 'Ciclo hormonal', d: 'En los días antes de la regla', si: (x) => x.critica },
  { id: 'acelerada', t: 'Acelerada y agotada', d: 'De madrugada, o tras noche corta o disgusto',
    si: (x) => (x.min != null && x.min < 360) || x.e.previos.some((p) => p === 'noche_corta' || p === 'disgusto') },
  { id: 'muchos', t: 'Muchos desencadenantes', d: 'Calor, olores, esfuerzo, fármacos o algo nuevo',
    si: (x) => x.nuevo || x.e.previos.some((p) => ['calor', 'olor', 'esfuerzo', 'farmaco'].includes(p)) },
]
export const MIN_EPISODIOS = 5
/** Conclusión del recuento: el patrón con más episodios y, si se queda cerca, el segundo. */
export function conclusion(cuentas: { t: string; n: number }[], total: number): { titulo: string; pie: string } {
  if (total < MIN_EPISODIOS) return { titulo: 'Aún no hay datos suficientes.', pie: `Hacen falta al menos ${MIN_EPISODIOS} episodios en 30 días; hay ${total}.` }
  const o = [...cuentas].sort((a, b) => b.n - a.n)
  const pie = `Con ${total} episodios es una pista, no una conclusión.`
  if (o[0].n < 3) return { titulo: 'Ningún patrón destaca.', pie }
  const cerca = o.filter((x) => x !== o[0] && x.n >= 3 && o[0].n - x.n <= 2)
  if (cerca.length > 1) return { titulo: 'Ningún patrón destaca sobre los demás.', pie }
  if (!cerca.length) return { titulo: `${o[0].t}.`, pie }
  return { titulo: o[0].n === cerca[0].n ? `${o[0].t} y ${cerca[0].t.toLowerCase()}, a la par.` : `${o[0].t} y, después, ${cerca[0].t.toLowerCase()}.`, pie }
}
