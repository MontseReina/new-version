/** Signos y síntomas: forma de los datos y cálculos. En el código solo van grupos neutros de
 *  partida; los grupos y opciones propios de cada usuaria viven en sus ajustes. */

import { nombresDe, PISTAS_MASTOCITO, PISTAS_REFLEJO, pistasDe, PREVIOS } from './pistas'

/** `retirada` (0.54.0): ya no se ofrece para marcar; solo se enseña en los días que la tienen marcada, para leerlos igual. */
export type Opcion = { id: string; nombre: string; retirada?: boolean }
/**
 * 'una': se elige una opción · 'varias': las que hagan falta · 'detalle': varias, y cada una
 * marcada pide hora, gravedad y si hubo ingreso en urgencias, con uno o más episodios al día · 'hambre', 'heces', 'micciones':
 * bloques fijos · 'texto': texto libre · 'escala': un número de 0 a 10.
 */
export type TipoGrupo = 'una' | 'varias' | 'detalle' | 'escala' | 'hambre' | 'heces' | 'micciones' | 'texto'
export const CON_OPCIONES: TipoGrupo[] = ['una', 'varias', 'detalle']
export const conOpciones = (t: TipoGrupo) => CON_OPCIONES.includes(t)
export type Grupo = {
  id: string
  nombre: string
  tipo: TipoGrupo
  opciones?: Opcion[]
  /** En grupos 'varias': la primera opción significa «nada» y quita las demás. */
  neutra?: boolean
  /** En grupos 'una' y 'varias': además de las opciones, una escala de 0 a 10 debajo. */
  con_escala?: boolean
  /** En grupos con escala: qué significan el 0 y el 10. */
  min_txt?: string
  max_txt?: string
  /** Pantalla en la que sale el grupo. Sin decir nada: los grupos 'detalle' van a Disautonomía; digestión, hambre, heces,
   *  micciones y los de texto libre, a Signos y síntomas (desde la 0.33.0); el resto, a Ciclo menstrual. */
  pagina?: Pagina
}
export type Pagina = 'disautonomia' | 'sintomas' | 'ciclo'
export const PAGINAS: [Pagina, string][] = [['disautonomia', 'Disautonomía'], ['sintomas', 'Signos y síntomas'], ['ciclo', 'Signos y síntomas · del ciclo']]
/** Grupos que, desde la 0.33.0, viven en Signos y síntomas: digestión, hambre, heces, micciones y texto libre. */
export const esDeSignos = (g: Grupo) => ['hambre', 'heces', 'micciones', 'texto'].includes(g.tipo) || /^digest/.test(g.id) || /^digest/i.test(slug(g.nombre))
export const paginaDe = (g: Grupo): Pagina => g.pagina ?? (g.tipo === 'detalle' ? 'disautonomia' : esDeSignos(g) ? 'sintomas' : 'ciclo')
export const gruposDePagina = (gs: Grupo[], p: Pagina) => gs.filter((g) => paginaDe(g) === p)
/** Micciones se retira de momento (0.51.0): no se pide ni se enseña, salvo en los días que ya la tienen anotada. */
export const esRetirado = (g: Grupo) => g.tipo === 'micciones'
const ordenSignos = (g: Grupo): number => {
  const n = slug(g.nombre)
  if (/^energ/.test(n) || /^energ/.test(g.id)) return 0
  if (/neuro|emocional/.test(n)) return 1
  if (/^compresi/.test(n)) return 2
  if (/ehlers|^eds/.test(n) || /^eds/.test(g.id)) return 3
  if (paginaDe(g) === 'ciclo') return /^dolor/.test(n) ? 4 : 5
  return 6
}
/**
 * Lo que enseña la pantalla Signos y síntomas (0.51.0): sus grupos y, además, los que antes salían debajo del ciclo
 * (dolor, herpes, secreción, piel, cabello, sexualidad…), para que cada cosa esté en un solo sitio. Orden: energía,
 * neurológico y emocional, compresión, Ehlers-Danlos, los del ciclo (dolor primero) y el resto; dentro de cada tramo,
 * el orden de «Editar mis grupos». Un solo recuadro de texto libre: los demás solo en los días que ya tienen algo escrito.
 * No cambia los ajustes guardados ni ningún dato.
 */
/** El grupo sin las opciones retiradas, salvo las que ese día están marcadas. */
export function sinRetiradas(g: Grupo, d: SintDia): Grupo {
  if (!(g.opciones ?? []).some((o) => o.retirada)) return g
  return { ...g, opciones: g.opciones!.filter((o) => !o.retirada || (d.sel?.[g.id] ?? []).includes(o.id)) }
}
export function gruposDeSignos(gs: Grupo[], d: SintDia): { resto: Grupo[]; texto: Grupo[] } {
  const mios = gs.filter((g) => g.tipo !== 'detalle' && paginaDe(g) !== 'disautonomia')
  const conMicciones = d.micciones != null || d.orina_color != null
  const resto = mios.filter((g) => g.tipo !== 'texto' && (!esRetirado(g) || conMicciones))
    .map((g, i) => ({ g, i })).sort((a, b) => ordenSignos(a.g) - ordenSignos(b.g) || a.i - b.i).map(({ g }) => sinRetiradas(g, d))
  const textos = mios.filter((g) => g.tipo === 'texto')
  const principal = textos.find((g) => /^otros/.test(slug(g.nombre))) ?? textos[0]
  const texto = textos.filter((g) => g === principal || !!d.texto?.[g.id]?.trim())
  return { resto, texto }
}
export type SintCfg = {
  grupos?: Grupo[]
  /** Botones rápidos de «Qué hice» en cada episodio (lo que se tomó o se hizo). Viven en los ajustes de cada usuaria. */
  acciones?: string[]
  /** Grupos de partida nuevos que ya se añadieron a sus grupos (para no volver a ponerlos si los quita). */
  extras?: string[]
}

export type Detalle = {
  hora?: string | null
  gravedad?: number | null
  urgencias?: boolean | null
  /** Qué hice: botones rápidos marcados (por nombre, tal como están en los ajustes). */
  acciones?: string[] | null
  /** Qué hice, con mis palabras. */
  hice?: string | null
  /** Datos del episodio (desde la 0.24.0). Los sí/no quedan sin contestar (null) hasta que se toca uno. */
  prodromo?: string | null
  duracion?: Tiempo | null
  conocimiento?: boolean | null
  conocimiento_t?: Tiempo | null
  movimientos?: boolean | null
  dolor_barriga?: boolean | null
  nauseas?: boolean | null
  sudor_frio?: boolean | null
  desencadenantes?: string | null
  /** Qué había pasado antes, en botones, y hacia dónde apunta (ids de pistas.ts), desde la 0.50.0. */
  previos?: string[] | null
  pistas?: string[] | null
  /** Episodio terminado y plegado con «Guardar» (desde la 0.27.1); solo afecta a cómo se ve. */
  guardado?: boolean | null
  /** Otros tipos del mismo episodio, además de la opción bajo la que se guarda (desde la 0.27.2):
   *  un episodio puede ser a la vez «Mareos» y «Ansiedad», por ejemplo. */
  tipos?: string[] | null
}

/** Todos los tipos (ids) de un episodio: la opción bajo la que se guarda y los demás que lleve. */
export const tiposEpisodio = (id: string, x: Detalle) => [id, ...(x.tipos ?? []).filter((t) => t !== id)]
/** Si un día tiene algún episodio de un tipo, aunque esté guardado bajo otra opción. */
export function diaConTipo(g: Grupo, d: SintDia, id: string) {
  if (d.sel?.[g.id]?.includes(id)) return true
  return Object.values(d.det?.[g.id] ?? {}).some((x) => episodiosOpcion(x).some((e) => (e.tipos ?? []).includes(id)))
}
/** Un tiempo con su unidad, tal como se anota: «20 min», «2 h», «30 s». */
export type Tiempo = { n?: number | null; u?: 'seg' | 'min' | 'h' | null }
export const UNIDADES: ['seg' | 'min' | 'h', string][] = [['seg', 's'], ['min', 'min'], ['h', 'h']]
export const textoTiempo = (t?: Tiempo | null) => (t?.n != null ? `${t.n} ${UNIDADES.find(([k]) => k === (t.u ?? 'min'))![1]}` : '')
/** Sí/no del episodio, en el orden en que se enseñan. */
export const SI_NO_EPISODIO: ['movimientos' | 'dolor_barriga' | 'nauseas' | 'sudor_frio', string][] = [
  ['movimientos', 'Movimientos (descarga adrenérgica)'], ['dolor_barriga', 'Dolor de barriga'], ['nauseas', 'Náuseas'], ['sudor_frio', 'Sudor frío'],
]
/** Datos del episodio en una línea, para los informes. */
export function textoDetalle(x: Detalle): string {
  const sn = (v: boolean | null | undefined, l: string) => (v == null ? '' : `${l}: ${v ? 'sí' : 'no'}`)
  return [
    x.prodromo && `pródromo: ${x.prodromo}`,
    textoTiempo(x.duracion) && `duración ${textoTiempo(x.duracion)}`,
    x.conocimiento == null ? '' : x.conocimiento ? `pérdida de conocimiento${textoTiempo(x.conocimiento_t) ? ` (${textoTiempo(x.conocimiento_t)})` : ''}` : 'sin pérdida de conocimiento',
    ...SI_NO_EPISODIO.map(([k, l]) => sn(x[k], l.toLowerCase())),
    x.previos?.length && `antes: ${nombresDe(x.previos, PREVIOS)}`,
    x.desencadenantes && `desencadenantes: ${x.desencadenantes}`,
    // Solo si marcó alguna pista: la de la duración, sola, ya se lee en «duración».
    x.pistas?.length && [['reflejo vasovagal', PISTAS_REFLEJO], ['mastocito', PISTAS_MASTOCITO]].map(([n, de]) => { const t = nombresDe(pistasDe(x), de as typeof PISTAS_REFLEJO); return t && `pistas de ${n as string}: ${t}` }).filter(Boolean).join(' · '),
  ].filter(Boolean).join(' · ')
}

/** Una toma de constantes a una hora. Todos los campos son opcionales: se anota lo que se haya medido. */
export type Medida = {
  hora?: string | null
  /** Frecuencia cardíaca, latidos por minuto. */
  fc?: number | null
  /** Tensión arterial sistólica y diastólica, mmHg. */
  pas?: number | null
  pad?: number | null
  /** Glucosa capilar, mg/dl. */
  glucosa?: number | null
  /** Saturación de oxígeno, %. */
  spo2?: number | null
  posicion?: Posicion | null
  /** Tipo de medición hasta la 0.22.1 (uno solo). Desde la 0.23.0 se guarda en `tipos`; leer con `tiposDe`. */
  tipo?: TipoMedida | null
  /** Tipos de medición de la toma (desde la 0.23.0): se pueden combinar, p. ej. durante el episodio y postprandial.
   *  «Medición habitual» y «Durante el episodio» se excluyen entre sí. */
  tipos?: TipoMedida[] | null
  /** En las postprandiales: minutos desde que terminó de comer (15, 30, 60, 90 o 120). */
  min_comida?: number | null
  /** Hidratación antes de medir: sin hidratar todavía, ya hidratada o rescate con electrolitos rápidos (desde la 0.30.0). */
  hidratacion?: Hidratacion | null
  /** Rescate con hidroelectrolíticos durante un episodio (desde la 0.30.0): hora a la que se tomaron y cuáles
   *  (`RESCATE_TIPOS`: fast sublinguales, electrolitos disueltos en 500 ml, o los dos). Las tomas del mismo rescate
   *  comparten la hora; la toma anterior a esa hora es la de antes de tomarlos. */
  rescate_hora?: string | null
  rescate_tipos?: string[] | null
  /** Constantes que se intentaron y no se pudieron medir. */
  no_medible?: CampoMedida[] | null
  /** El tensiómetro no capta la tensión porque está muy baja (es un hallazgo, no una toma que falte). */
  ta_no_capta?: boolean | null
  /** Notas de la toma, con sus palabras: qué estaba pasando, qué había comido, cómo se encontraba… */
  nota?: string | null
  /** Toma que empezó como rato de pulso alto del anillo Oura y se completó a mano. */
  de_oura?: boolean | null
  /** Toma que llegó del reloj (Apple Salud): hora de la lectura del reloj, para no enseñarla dos veces (desde la 0.25.0). */
  de_reloj?: string | null
  /** Toma abierta con «Siento taquicardia ahora» (desde la 0.25.0): el pulso del reloj de ese minuto se rellena solo. */
  taquicardia?: boolean | null
  /** El pulso de la toma lo puso el reloj (no se tecleó). */
  fc_de_reloj?: boolean | null
  /** Medición fija del día a la que pertenece (desde la 0.24.0). Sin ella, es una toma esporádica. */
  momento?: Momento | null
  /** En «Poslevantarme»: minutos que llevaba de pie al medir (test de bipedestación, desde la 0.24.0). */
  min_de_pie?: number | null
  /** Qué notaba al medir (tomas del test de pie, desde la 0.26.0), con los nombres de `SINTOMAS_TEST`. */
  sintomas?: string[] | null
  /** Esporádica clasificada en un momento del día (desde la 0.27.0): cuando ese momento fijo ya tiene toma, o para
   *  situar una toma suelta. No ocupa la medición fija. */
  cuando?: Momento | null
  /** Esporádica enviada a la hoja Episodio como disautonomía (aleatoria, nocturna o postprandial), desde la 0.29.0:
   *  grupo y opción del episodio. El episodio se une a la toma por la hora. */
  episodio_de?: EnlaceEpisodio | null
}
export type EnlaceEpisodio = { grupo: string; opcion: string }
/** Test de pie del día (desde la 0.26.0, además de la hora de inicio): lo hecho antes y si lo cortó sentándose o tumbándose. */
export type TestPie = {
  inicio?: string | null
  /** Marcas de `ANTES_TEST`. */
  antes?: string[] | null
  /** Se sentó o se tumbó antes de acabar: minuto del test, hora, motivo y la toma ya sentada. */
  sentada?: { min: number; hora: string; motivo?: string[] | null; fc?: number | null; pas?: number | null; pad?: number | null } | null
  /** Se mareó al incorporarse y se le pasó en menos de un minuto (orienta a hipotensión ortostática inicial, que el tensiómetro no capta). */
  mareo_inicial?: boolean | null
}
/** Mediciones fijas del día, en su orden. */
export type Momento = 'levantarme' | 'poslevantarme' | 'tarde_tumbada' | 'tarde_de_pie' | 'antes_desayunar' | 'despues_desayunar' | 'media_manana' | 'antes_comer' | 'despues_comer' | 'media_tarde' | 'antes_cenar' | 'despues_cenar' | 'antes_cama'
export const MOMENTOS: [Momento, string][] = [
  ['levantarme', 'Al levantarme'],
  ['poslevantarme', 'Poslevantarme'],
  ['antes_desayunar', 'Antes de desayunar'],
  ['despues_desayunar', 'Después de desayunar'],
  ['media_manana', 'Media mañana'],
  ['antes_comer', 'Antes de comer'],
  ['despues_comer', 'Después de comer'],
  ['media_tarde', 'Media tarde'],
  ['antes_cenar', 'Antes de cenar'],
  ['despues_cenar', 'Después de cenar'],
  ['antes_cama', 'Antes de irme a la cama'],
  ['tarde_tumbada', 'Tarde · tumbada'],
  ['tarde_de_pie', 'Tarde · de pie'],
]
/** Mediciones fijas del test de pie (hoja POTS) y del resto del día (hoja Hipotensión), desde la 0.27.0. */
export const MOMENTOS_TEST: Momento[] = ['levantarme', 'poslevantarme']
/** Segundo test de pie, por la tarde (desde la 0.28.0): tumbada y de pie al 1, 3, 5 y 10 minutos, igual que el de la mañana. */
export const MOMENTOS_TEST_TARDE: Momento[] = ['tarde_tumbada', 'tarde_de_pie']
export type SesionTest = 'manana' | 'tarde'
/** Momentos, campo del día y etiquetas de cada test de pie. */
export const SESIONES_TEST: { [k in SesionTest]: { tumbada: Momento; dePie: Momento; campo: 'test_pie' | 'test_pie_tarde'; nombre: string } } = {
  manana: { tumbada: 'levantarme', dePie: 'poslevantarme', campo: 'test_pie', nombre: 'de la mañana' },
  tarde: { tumbada: 'tarde_tumbada', dePie: 'tarde_de_pie', campo: 'test_pie_tarde', nombre: 'de la tarde' },
}
/** ¿Es una toma de alguno de los dos tests de pie? */
export const esMomentoTest = (m?: Momento | null) => !!m && (MOMENTOS_TEST.includes(m) || MOMENTOS_TEST_TARDE.includes(m))
export const esTumbadaTest = (m?: Momento | null) => m === 'levantarme' || m === 'tarde_tumbada'
export const esDePieTest = (m?: Momento | null) => m === 'poslevantarme' || m === 'tarde_de_pie'
export const MOMENTOS_DIA: Momento[] = ['antes_desayunar', 'despues_desayunar', 'media_manana', 'antes_comer', 'despues_comer', 'media_tarde', 'antes_cenar', 'despues_cenar', 'antes_cama']
/** Parejas antes / después de cada comida, para la hipotensión postprandial. */
export const PAREJAS_COMIDA: [string, Momento, Momento][] = [['Desayuno', 'antes_desayunar', 'despues_desayunar'], ['Comida', 'antes_comer', 'despues_comer'], ['Cena', 'antes_cenar', 'despues_cenar']]
const esDespues = (m: Momento) => m === 'despues_desayunar' || m === 'despues_comer' || m === 'despues_cenar'
export const etiquetaMomento = (m?: Momento | null) => (m ? MOMENTOS.find(([k]) => k === m)?.[1] ?? '' : '')
/** Momento con sus minutos de pie: «Poslevantarme (5 min de pie)». */
export const etiquetaToma = (m: Medida) => {
  const e = etiquetaMomento(m.momento)
  if (!e && m.cuando) return `${etiquetaMomento(m.cuando)} (esporádica)`
  return e && m.min_de_pie ? `${e} (${m.min_de_pie} min de pie)` : e
}
/** Momentos fijos con varias tomas: en «Poslevantarme», el test de bipedestación al 1, 3, 5 y 10 minutos de pie
 *  (desde la 0.26.0; hasta entonces, solo 5 y 10). La hipotensión ortostática clásica se mira en los 3 primeros minutos. */
export const MINUTOS_DE_PIE = [1, 3, 5, 10]
/** Minutos del test con aviso al móvil (el de 1 y 3 minutos suena solo en la app, que está abierta). */
export const MINUTOS_AVISO_PIE = [5, 10]
/** «Antes del test»: lo que puede cambiar la respuesta del test y conviene que quede anotado. */
export const ANTES_TEST = ['Sin beber aún', 'Ampolla o agua', 'Sal', 'Hidroelectrolíticos fast', 'Hidroelectrolíticos de rescate', 'Medias o faja', 'Café', 'Medicación']
/** Síntomas que se marcan en cada toma del test de pie. */
export const SINTOMAS_TEST = ['Mareo', 'Palpitaciones', 'Visión borrosa', 'Temblor', 'Náusea', 'Calor', 'Frío', 'Debilidad', 'Niebla mental', 'Nada']
export const subtomasDe = (m: Momento): (number | null)[] => (esDePieTest(m) ? MINUTOS_DE_PIE : [null])
/** Minuto del test que se hace sentada (0.51.0): tumbada → sentada al minuto → de pie a los 3, 5 y 10. */
export const MINUTO_SENTADA = 1
/** Lo que suele notar en el test de la mañana: viene marcado y se desmarca con un toque (0.51.0). */
export const SINTOMAS_HABITUALES = ['Mareo', 'Palpitaciones', 'Debilidad']
const esTestManana = (m?: Momento | null) => !!m && MOMENTOS_TEST.includes(m)
/** Postura con la que nace una toma del test: tumbada la basal, sentada la del minuto 1 y de pie las demás. */
export const posturaTest = (m: Momento, minDePie: number | null): Posicion | null =>
  esTumbadaTest(m) ? 'tumbada' : esDePieTest(m) ? (minDePie === MINUTO_SENTADA ? 'sentada' : 'de_pie') : null
/** Cómo nace una medición fija: habitual (las de después de desayunar, comer y cenar, además postprandial); la postura del test
 *  (tumbada, sentada al minuto, de pie después) y, en el test de la mañana, sin hidratar y con lo que suele notar.
 *  `conSintomas: false` para las tomas que llegan solas del reloj: lo que nota solo lo puede decir ella. */
export function porDefectoMomento(m: Momento, minDePie: number | null, conSintomas = true): Medida {
  const postura = posturaTest(m, minDePie)
  return {
    momento: m,
    tipos: esDespues(m) ? ['habitual', 'postprandial'] : ['habitual'],
    ...(postura ? { posicion: postura } : {}),
    ...(minDePie ? { min_de_pie: minDePie } : {}),
    ...(esTestManana(m) ? { hidratacion: 'sin' as const, ...(conSintomas ? { sintomas: [...SINTOMAS_HABITUALES] } : {}) } : {}),
  }
}
/** ¿Tiene la toma algo anotado además de la hora, el tipo, la postura y lo que ya viene puesto (en el test de la mañana, «sin hidratar»)? */
export function medidaConDatos(m: Medida) {
  const hidratacionPuesta = !!m.hidratacion && !(m.hidratacion === 'sin' && esTestManana(m.momento))
  return [m.fc, m.pas, m.pad, m.glucosa, m.spo2].some((v) => v != null) || !!m.ta_no_capta || !!(m.no_medible ?? []).length || hidratacionPuesta || !!m.nota
}
export type CampoMedida = 'fc' | 'ta' | 'glucosa' | 'spo2'
export type TipoMedida = 'habitual' | 'episodio' | 'postprandial'
export const TIPOS_MEDIDA: [TipoMedida, string][] = [['habitual', 'Medición habitual'], ['episodio', 'Durante el episodio'], ['postprandial', 'Postprandial']]
/** Tipos de una toma, guardada con la forma antigua (`tipo`) o con la nueva (`tipos`). */
export function tiposDe(m: Medida): TipoMedida[] {
  if (m.tipos) return TIPOS_MEDIDA.map(([k]) => k).filter((k) => m.tipos!.includes(k))
  return m.tipo ? [m.tipo] : []
}
/** Marca o desmarca un tipo. «Medición habitual» y «Durante el episodio» no van juntas: al marcar una se quita la otra. */
export function alternarTipo(m: Medida, k: TipoMedida): Medida {
  const ahora = tiposDe(m)
  let nuevos = ahora.includes(k) ? ahora.filter((x) => x !== k) : [...ahora, k]
  if (!ahora.includes(k) && k === 'habitual') nuevos = nuevos.filter((x) => x !== 'episodio')
  if (!ahora.includes(k) && k === 'episodio') nuevos = nuevos.filter((x) => x !== 'habitual')
  return { tipo: null, tipos: nuevos.length ? nuevos : null, ...(nuevos.includes('postprandial') ? {} : { min_comida: null }) }
}
/** Botones de «Tiempo desde que terminé de comer» en las tomas postprandiales. */
export const MIN_COMIDA = [15, 30, 60, 90, 120]
const txtMin = (n: number) => (n >= 120 ? '2 h o más' : `${n} min`)
export const etiquetaMinComida = (n: number) => txtMin(n)
/** Tipos en texto: «Durante el episodio · postprandial». */
export function textoTipos(m: Medida) {
  const ts = tiposDe(m)
  return ts.map((k, i) => {
    const l = TIPOS_MEDIDA.find(([x]) => x === k)![1]
    const t = i === 0 ? l : l.toLowerCase()
    return k === 'postprandial' && m.min_comida ? `${t} (${txtMin(m.min_comida)} tras comer)` : t
  }).join(' · ')
}
export type Posicion = 'tumbada' | 'sentada' | 'de_pie' | 'caminando'
export const POSICIONES: [Posicion, string][] = [['tumbada', 'Tumbada'], ['sentada', 'Sentada'], ['de_pie', 'De pie'], ['caminando', 'Caminando']]
export type Hidratacion = 'sin' | 'con' | 'rescate'
export const HIDRATACIONES: [Hidratacion, string][] = [['sin', 'Sin hidratar'], ['con', 'Con hidratación'], ['rescate', 'Hidroelectrolíticos (rescate)']]
/** Hidroelectrolíticos de rescate: los fast (sublinguales) y los electrolitos que se disuelven en 500 ml. Se pueden marcar los dos. */
export const RESCATE_TIPOS: [string, string][] = [['fast', 'Fast (sublinguales)'], ['500', 'Electrolitos en 500 ml']]
/** Tomas de respuesta al rescate: minutos después de tomarlos. */
export const RESCATE_MIN = [15, 30]
const minHM = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5))
/** Minutos de la toma respecto al rescate: negativo, antes de tomarlos; null si falta alguna hora. */
export function minTrasRescate(m: Medida): number | null {
  if (m.hidratacion !== 'rescate' || !m.rescate_hora || !m.hora) return null
  let d = minHM(m.hora) - minHM(m.rescate_hora)
  if (d < -12 * 60) d += 24 * 60
  return d
}
/** Hora HH:MM sumando minutos (da la vuelta a medianoche). */
export function sumarMin(h: string, n: number) {
  const t = (((minHM(h) + n) % 1440) + 1440) % 1440
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}
/** Hidratación en texto, para la toma y los informes: «antes del rescate con hidroelectrolíticos (12:45 · fast sublinguales)»
 *  o «15 min tras hidroelectrolíticos de rescate (…)». */
export function textoHidratacion(m: Medida): string {
  if (!m.hidratacion) return ''
  if (m.hidratacion !== 'rescate') return HIDRATACIONES.find(([k]) => k === m.hidratacion)?.[1].toLowerCase() ?? ''
  const tipos = RESCATE_TIPOS.filter(([k]) => (m.rescate_tipos ?? []).includes(k)).map(([, l]) => l.toLowerCase()).join(' + ')
  const datos = [m.rescate_hora, tipos].filter(Boolean).join(' · ')
  const d = minTrasRescate(m)
  const cuando = d == null ? 'rescate con hidroelectrolíticos' : d < 0 ? 'antes del rescate con hidroelectrolíticos' : `${d} min tras hidroelectrolíticos de rescate`
  return datos ? `${cuando} (${datos})` : cuando
}
/** Valores fuera de los rangos de referencia generales del adulto, para resaltarlos (no son un diagnóstico). */
export function avisosMedida(m: Medida): string[] {
  const out: string[] = []
  if (m.ta_no_capta) out.push('Tensión tan baja que no se capta')
  if ((m.pas != null && m.pas < 90) || (m.pad != null && m.pad < 60)) out.push('Tensión baja')
  if (m.pas != null && m.pas >= 140) out.push('Tensión alta')
  if (m.fc != null && m.fc > 100) out.push('Taquicardia')
  if (m.fc != null && m.fc < 50) out.push('Bradicardia')
  if (m.spo2 != null && m.spo2 < 95) out.push('Saturación baja')
  if (m.glucosa != null && m.glucosa < 70) out.push('Glucosa baja')
  if (m.glucosa != null && m.glucosa > 140) out.push('Glucosa alta')
  return out
}
/** Constantes de una toma en una línea: «FC 108 lpm · TA 97/79 mmHg · Glucosa 85 mg/dl · SatO₂ 98 % · de pie». */
export function lineaMedida(m: Medida) {
  const no = (c: CampoMedida) => (m.no_medible ?? []).includes(c)
  const partes = [
    etiquetaToma(m),
    textoTipos(m),
    m.fc != null ? `FC ${m.fc} lpm` : no('fc') && 'FC no medible',
    m.pas != null || m.pad != null ? `TA ${m.pas ?? '—'}/${m.pad ?? '—'} mmHg` : m.ta_no_capta ? 'TA indetectable (el tensiómetro no la capta, muy baja)' : no('ta') && 'TA no medible',
    m.glucosa != null ? `Glucosa ${m.glucosa} mg/dl` : no('glucosa') && 'glucosa no medible',
    m.spo2 != null ? `SatO₂ ${m.spo2} %` : no('spo2') && 'SatO₂ no medible',
    m.posicion && POSICIONES.find(([k]) => k === m.posicion)?.[1].toLowerCase(),
    textoHidratacion(m),
    (m.sintomas ?? []).length > 0 && `notaba: ${m.sintomas!.join(', ').toLowerCase()}`,
  ].filter(Boolean)
  return partes.join(' · ')
}
/** Episodios de una opción en un día. Hasta la 0.13.5 se guardaba uno solo (objeto); desde la 0.13.6, una lista. */
export type DetOpcion = Detalle | Detalle[]
/** Lee los episodios de una opción, se guardaran con la forma antigua o con la nueva. */
export function episodiosOpcion(x: DetOpcion | null | undefined): Detalle[] {
  return x == null ? [] : Array.isArray(x) ? x : [x]
}
export type Deposicion = { bristol?: number | null; color?: string | null; restos?: boolean | null; flotan?: boolean | null; brillo?: boolean | null; sangre?: boolean | null }
export const COMIDAS = [['de', 'Desayuno'], ['co', 'Comida'], ['ce', 'Cena']] as const
export type Comida = (typeof COMIDAS)[number][0]

export type SintDia = {
  /** Test de bipedestación de la mañana: hora (HH:MM:SS) a la que se puso de pie, para avisar en cada toma. */
  test_pie?: TestPie | null
  /** Test de pie de la tarde (desde la 0.28.0): mismos campos que el de la mañana. */
  test_pie_tarde?: TestPie | null
  /** Opciones marcadas de cada grupo, por id. */
  sel?: { [grupo: string]: string[] }
  /** Intensidad de 0 a 10 de las opciones marcadas que alimentan el cubo de SAMA (0.52.0), por id de opción. */
  fuerza?: { [opcion: string]: number }
  /** Hora, gravedad y urgencias de cada episodio de las opciones marcadas en los grupos 'detalle'
   *  (una misma opción puede repetirse en el día: después de comer y en la cena, por ejemplo). */
  det?: { [grupo: string]: { [opcion: string]: DetOpcion } }
  /** Hambre de 0 a 10 antes de desayuno, comida y cena. */
  hambre?: { [k in Comida]?: number | null }
  sin_hambre?: boolean | null
  /** Una entrada por deposición. `sin_heces` = hoy no ha habido. */
  heces?: Deposicion[]
  sin_heces?: boolean | null
  micciones?: number | null
  /** Color de la orina, de 1 (transparente) a 6 (marrón o rojizo). */
  orina_color?: number | null
  orina_olor?: boolean | null
  /** Valor de 0 a 10 de los grupos 'escala'. */
  escala?: { [grupo: string]: number | null }
  /** Texto libre de los grupos 'texto'. */
  texto?: { [grupo: string]: string }
  /** Tomas de constantes del día (frecuencia cardíaca, tensión, glucosa, saturación), cada una con su hora. */
  constantes?: Medida[]
  /** Reacciones al comer (desde la 0.33.0): qué comí, cuánto después empezó, qué noté por aparatos, intensidad y qué hice. */
  reacciones?: Reaccion[]
  /** Observaciones de los ratos a 100 lpm o más del pulso del día (reloj u Oura), por clave `reloj|HH:MM` u `oura|HH:MM`. */
  obs_ratos?: { [clave: string]: string }
}

const op = (...nombres: string[]): Opcion[] => nombres.map((n) => ({ id: slug(n), nombre: n }))
export function slug(t: string) {
  return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'x'
}
/** Id nuevo a partir de un nombre, sin repetir ninguno de `usados`. */
export function idLibre(nombre: string, usados: string[]) {
  const base = slug(nombre)
  let id = base
  for (let i = 2; usados.includes(id); i++) id = base + '_' + i
  return id
}

/** Grupos de Disautonomía de la 0.24.0: compresión del día y signos que orientan a Ehlers-Danlos, a compresiones
 *  vasculares abdominales o a activación mastocitaria. Se añaden una vez a los grupos guardados de cada usuaria
 *  (después los edita como los demás). */
export const EXTRAS_024 = 'disautonomia-0.24.0'
export const GRUPOS_DISAUTONOMIA: Grupo[] = [
  { id: 'compresion', nombre: 'Compresión', tipo: 'varias', neutra: true, pagina: 'disautonomia', opciones: op('Sin compresión', 'Medias', 'Faja abdominal') },
  { id: 'eds_compresiones', nombre: 'Ehlers-Danlos y compresiones', tipo: 'varias', neutra: true, pagina: 'disautonomia', opciones: op(
    'Nada hoy',
    'Dolor abdominal después de comer', 'Saciedad precoz', 'Náuseas', 'Vómitos después de comer', 'Disfagia', 'Alivio tumbada boca arriba', 'Alivio tumbada boca abajo', 'Alivio tumbada sobre el lado izquierdo',
    'Dolor pélvico que empeora de pie', 'Sangre en la orina',
    'Rubor o enrojecimiento', 'Sofocos', 'Picor', 'Granitos que pican', 'Habones (ronchas)', 'Dermografismo (marcas al rascar)', 'Congestión nasal',
    'Subluxación o luxación', 'Dolor articular', 'Dolor de cuello', 'Hematomas sin golpe', 'Piernas o manos moradas de pie', 'Manos y pies fríos',
  ) },
  { id: 'signos_disautonomia', nombre: 'Signos y síntomas', tipo: 'texto', pagina: 'disautonomia' },
]
/** 0.27.1: «Disfagia» en «Ehlers-Danlos y compresiones», detrás de «Vómitos después de comer». */
export const EXTRAS_0271 = 'disautonomia-0.27.1-disfagia'
/** 0.29.1: «Náuseas» detrás de «Saciedad precoz» y «Dolor de cuello» detrás de «Dolor articular». */
export const EXTRAS_0291 = 'disautonomia-0.29.1-nauseas-cuello'
const NUEVAS_0291: { id: string; nombre: string; tras: string }[] = [
  { id: 'nauseas', nombre: 'Náuseas', tras: 'saciedad_precoz' },
  { id: 'dolor_de_cuello', nombre: 'Dolor de cuello', tras: 'dolor_articular' },
]
/** 0.33.0: digestión, hambre, heces, micciones y texto libre pasan de Ciclo menstrual a Signos y síntomas. */
export const EXTRAS_0330 = 'signos-0.33.0'
/** 0.35.0: texto libre «Signos y síntomas» en Disautonomía, justo debajo de «Ehlers-Danlos y compresiones». */
export const EXTRAS_0350 = 'disautonomia-0.35.0-signos-texto'
/** 0.40.0: «Disautonomía de madrugada» detrás de «Disautonomía nocturna»: lo que pasa a partir de las 00:01 ya es el día
 *  siguiente y se anota en él; «nocturna» queda para lo que pasa antes de medianoche. */
export const EXTRAS_0400 = 'disautonomia-0.40.0-madrugada'
/** 0.52.0: «Granitos que pican» en «Ehlers-Danlos y compresiones», detrás de «Picor»; el cubo de SAMA la lee de aquí. */
export const EXTRAS_0520 = 'signos-0.52.0-granitos'
/** 0.54.0: «Náuseas» se deja de ofrecer en «Ehlers-Danlos y compresiones» si está en otro grupo (Digestión). */
export const EXTRAS_0540 = 'signos-0.54.0-nauseas-solo-digestion'
export const NOMBRE_MADRUGADA = 'Disautonomía de madrugada'
const esOpcionDe = (nombre: string, clase: string) => sinTildes(nombre).includes('disautonom') && sinTildes(nombre).includes(clase)
/** Grupo de episodios con la opción nocturna, y los ids de la nocturna y de la de madrugada (si ya existe). */
export function opcionesMadrugada(grupos: Grupo[]): { grupo: string; nocturna: string; madrugada: string | null } | null {
  for (const g of grupos.filter((x) => x.tipo === 'detalle')) {
    const n = (g.opciones ?? []).find((o) => esOpcionDe(o.nombre, 'nocturna'))
    if (n) return { grupo: g.id, nocturna: n.id, madrugada: (g.opciones ?? []).find((o) => esOpcionDe(o.nombre, 'madrugada'))?.id ?? null }
  }
  return null
}
/** ¿Es de madrugada la hora de un episodio? De las 00:01 a las 11:59 (un episodio anotado como nocturno con esa hora ya es del día siguiente). */
export const horaDeMadrugada = (h?: string | null) => !!h && h.slice(0, 5) >= '00:01' && h.slice(0, 5) < '12:00'
/** Pasa a «de madrugada» los episodios nocturnos del día con hora de madrugada: los guardados bajo la nocturna, los que
 *  la llevan como tipo añadido y el enlace de las tomas esporádicas enviadas a esos episodios. Devuelve el día cambiado
 *  y cuántos episodios pasó, o null si no hay nada que cambiar. */
export function pasarAMadrugada(d: SintDia, o: { grupo: string; nocturna: string; madrugada: string }): { dia: SintDia; n: number } | null {
  let n = 0
  const det = { ...(d.det ?? {}) }
  const sel = { ...(d.sel ?? {}) }
  const dg = { ...(det[o.grupo] ?? {}) }
  // 1. Episodios guardados bajo la opción nocturna.
  const noct = episodiosOpcion(dg[o.nocturna])
  const pasan = noct.filter((e) => horaDeMadrugada(e.hora))
  if (pasan.length) {
    n += pasan.length
    const quedan = noct.filter((e) => !horaDeMadrugada(e.hora))
    const cambiaTipos = (e: Detalle): Detalle => (e.tipos ? { ...e, tipos: e.tipos.map((t) => (t === o.nocturna ? o.madrugada : t)) } : e)
    dg[o.madrugada] = [...episodiosOpcion(dg[o.madrugada]), ...pasan.map(cambiaTipos)]
    if (quedan.length) dg[o.nocturna] = quedan
    else delete dg[o.nocturna]
    let s = sel[o.grupo] ?? []
    if (!quedan.length) s = s.filter((x) => x !== o.nocturna)
    if (!s.includes(o.madrugada)) s = [...s, o.madrugada]
    sel[o.grupo] = s
  }
  // 2. Episodios guardados bajo otra opción que llevan la nocturna como tipo añadido (p. ej. «Mareos + Disautonomía nocturna»).
  for (const [op, v] of Object.entries(dg)) {
    if (op === o.nocturna) continue
    const xs = episodiosOpcion(v)
    let toca = false
    const nuevos = xs.map((e) => {
      if (!horaDeMadrugada(e.hora) || !(e.tipos ?? []).includes(o.nocturna)) return e
      toca = true
      if (op !== o.madrugada) n++
      return { ...e, tipos: [...new Set(e.tipos!.map((t) => (t === o.nocturna ? o.madrugada : t)))] }
    })
    if (toca) dg[op] = nuevos
  }
  // 3. Tomas esporádicas enviadas a un episodio nocturno de esa hora.
  const enlazada = (x: Medida) => x.episodio_de?.grupo === o.grupo && x.episodio_de.opcion === o.nocturna && horaDeMadrugada(x.hora)
  const hayTomas = (d.constantes ?? []).some(enlazada)
  if (!n && !hayTomas) return null
  const tomas = hayTomas ? d.constantes!.map((x) => (enlazada(x) ? { ...x, episodio_de: { grupo: o.grupo, opcion: o.madrugada } } : x)) : d.constantes
  det[o.grupo] = dg
  return { dia: { ...d, det, sel, ...(tomas ? { constantes: tomas } : {}) }, n }
}
/** Grupos de la usuaria con las novedades de la 0.24.0, la 0.27.1, la 0.29.1, la 0.33.0, la 0.35.0 y la 0.40.0 añadidas una sola vez, o null si no hay nada
 *  que añadir (o si aún no tiene grupos guardados). */
export function conGruposNuevos(c: SintCfg | null): Partial<SintCfg> | null {
  if (!c || !Array.isArray(c.grupos)) return null
  let grupos = c.grupos
  const extras = [...(c.extras ?? [])]
  if (!extras.includes(EXTRAS_024)) {
    const ids = new Set(grupos.map((g) => g.id))
    grupos = [...grupos, ...GRUPOS_DISAUTONOMIA.filter((g) => !ids.has(g.id))]
    extras.push(EXTRAS_024)
  }
  if (!extras.includes(EXTRAS_0271)) {
    grupos = grupos.map((g) => {
      if (g.id !== 'eds_compresiones' || (g.opciones ?? []).some((o) => o.id === 'disfagia')) return g
      const ops = [...(g.opciones ?? [])]
      const tras = ops.findIndex((o) => o.id === 'vomitos_despues_de_comer')
      ops.splice(tras < 0 ? ops.length : tras + 1, 0, { id: 'disfagia', nombre: 'Disfagia' })
      return { ...g, opciones: ops }
    })
    extras.push(EXTRAS_0271)
  }
  if (!extras.includes(EXTRAS_0291)) {
    grupos = grupos.map((g) => {
      if (g.id !== 'eds_compresiones') return g
      const ops = [...(g.opciones ?? [])]
      for (const n of NUEVAS_0291) {
        if (ops.some((o) => o.id === n.id || o.nombre === n.nombre)) continue
        const tras = ops.findIndex((o) => o.id === n.tras)
        ops.splice(tras < 0 ? ops.length : tras + 1, 0, { id: n.id, nombre: n.nombre })
      }
      return { ...g, opciones: ops }
    })
    extras.push(EXTRAS_0291)
  }
  if (!extras.includes(EXTRAS_0330)) {
    grupos = grupos.map((g) => (g.tipo !== 'detalle' && esDeSignos(g) && (g.pagina ?? 'ciclo') === 'ciclo' ? { ...g, pagina: 'sintomas' as Pagina } : g))
    extras.push(EXTRAS_0330)
  }
  if (!extras.includes(EXTRAS_0350)) {
    const nuevo = GRUPOS_DISAUTONOMIA.find((g) => g.id === 'signos_disautonomia')!
    if (!grupos.some((g) => g.id === nuevo.id)) {
      const tras = grupos.findIndex((g) => g.id === 'eds_compresiones')
      grupos = [...grupos]
      grupos.splice(tras < 0 ? grupos.length : tras + 1, 0, nuevo)
    }
    extras.push(EXTRAS_0350)
  }
  if (!extras.includes(EXTRAS_0400)) {
    const m = opcionesMadrugada(grupos)
    if (m && !m.madrugada) {
      grupos = grupos.map((g) => {
        if (g.id !== m.grupo) return g
        const ops = [...(g.opciones ?? [])]
        const tras = ops.findIndex((x) => x.id === m.nocturna)
        ops.splice(tras + 1, 0, { id: idLibre(NOMBRE_MADRUGADA, ops.map((x) => x.id)), nombre: NOMBRE_MADRUGADA })
        return { ...g, opciones: ops }
      })
    }
    extras.push(EXTRAS_0400)
  }
  if (!extras.includes(EXTRAS_0520)) {
    grupos = grupos.map((g) => {
      if (g.id !== 'eds_compresiones' || (g.opciones ?? []).some((o) => o.id === 'granitos_que_pican' || o.nombre === 'Granitos que pican')) return g
      const ops = [...(g.opciones ?? [])]
      const tras = ops.findIndex((o) => o.id === 'picor')
      ops.splice(tras < 0 ? ops.length : tras + 1, 0, { id: 'granitos_que_pican', nombre: 'Granitos que pican' })
      return { ...g, opciones: ops }
    })
    extras.push(EXTRAS_0520)
  }
  if (!extras.includes(EXTRAS_0540)) {
    const enOtro = grupos.some((g) => g.id !== 'eds_compresiones' && g.tipo !== 'detalle' && (g.opciones ?? []).some((o) => esNauseas(o) && !o.retirada))
    if (enOtro) grupos = grupos.map((g) => (g.id !== 'eds_compresiones' ? g : { ...g, opciones: (g.opciones ?? []).map((o) => (esNauseas(o) ? { ...o, retirada: true } : o)) }))
    extras.push(EXTRAS_0540)
  }
  return extras.length === (c.extras ?? []).length ? null : { grupos, extras }
}

/** Grupos de partida, mientras la usuaria no guarde los suyos. */
export const GRUPOS_BASE: Grupo[] = [
  { id: 'digestion', nombre: 'Digestión', tipo: 'varias', neutra: true, opciones: op('Ok', 'Dolor de estómago', 'Náuseas', 'Hinchazón', 'Gases') },
  { id: 'hambre', nombre: 'Hambre', tipo: 'hambre' },
  { id: 'heces', nombre: 'Heces', tipo: 'heces' },
  { id: 'micciones', nombre: 'Micciones', tipo: 'micciones' },
  { id: 'dolor', nombre: 'Dolor', tipo: 'varias', neutra: true, opciones: op('Sin dolor', 'Cólicos', 'Ovulación', 'Sensibilidad en los senos', 'Cabeza', 'Lumbares') },
  { id: 'energia', nombre: 'Energía', tipo: 'una', opciones: op('Agotamiento', 'Cansancio', 'Ni fu ni fa', 'Ok', 'Enérgica', 'Alto rendimiento') },
  { id: 'secrecion', nombre: 'Secreción', tipo: 'una', opciones: op('Ninguna', 'Pegajosa', 'Cremosa', 'Clara de huevo', 'Atípica') },
  { id: 'piel', nombre: 'Piel', tipo: 'varias', neutra: true, opciones: op('Buena', 'Acné', 'Seca', 'Grasa', 'Con comezón') },
  { id: 'cabello', nombre: 'Cabello', tipo: 'varias', neutra: true, opciones: op('Normal', 'Bonito', 'Seco', 'Encrespado', 'Con caída', 'Cuero cabelludo graso', 'Cuero cabelludo seco') },
  { id: 'otros', nombre: 'Otros signos y síntomas', tipo: 'texto' },
  ...GRUPOS_DISAUTONOMIA,
]
/** ¿Lleva el grupo una escala de 0 a 10 (sola o debajo de sus opciones)? */
export const tieneEscala = (g: Grupo) => g.tipo === 'escala' || ((g.tipo === 'una' || g.tipo === 'varias') && !!g.con_escala)
export const gruposDe = (c: SintCfg | null) => c?.grupos ?? GRUPOS_BASE

/** Marca o desmarca una opción respetando el tipo del grupo y su opción neutra. */
export function alternar(g: Grupo, actuales: string[], id: string): string[] {
  if (actuales.includes(id)) return actuales.filter((x) => x !== id)
  if (g.tipo === 'una') return [id]
  const neutra = g.tipo === 'varias' && g.neutra ? g.opciones?.[0]?.id : undefined
  if (id === neutra) return [id]
  return [...actuales.filter((x) => x !== neutra), id]
}

export const BRISTOL = ['', 'Bolas duras separadas (estreñimiento)', 'Salchicha grumosa', 'Salchicha con grietas', 'Salchicha lisa y blanda (ideal)', 'Trozos blandos con bordes definidos', 'Pastosa, bordes irregulares', 'Líquida, sin trozos (diarrea)']
export const HECES_COLORES = [['marron', 'Marrón'], ['amarillento', 'Amarillento'], ['verdoso', 'Verdoso'], ['palido', 'Pálido'], ['negro', 'Muy oscuro o negro']] as const
export const HECES_MARCAS = [['flotan', 'Flotantes'], ['brillo', 'Brillantes'], ['restos', 'Restos de comida'], ['sangre', 'Con presencia de sangre']] as const
export const ORINA_COLORES = ['#f7f6ee', '#f6efb8', '#f1df6e', '#e6c53a', '#c9962a', '#9c4a24']
export const ORINA_NOMBRES = ['Transparente', 'Muy claro', 'Amarillo', 'Amarillo oscuro', 'Ámbar', 'Marrón / rojizo']

/** ¿Está respondido el grupo? `null` = no pide respuesta diaria (solo se marca si pasa algo). */
export function respondido(g: Grupo, d: SintDia): boolean | null {
  switch (g.tipo) {
    case 'una': return (d.sel?.[g.id]?.length ?? 0) > 0 || (!!g.con_escala && d.escala?.[g.id] != null)
    case 'escala': return d.escala?.[g.id] != null
    case 'varias': return g.neutra ? (d.sel?.[g.id]?.length ?? 0) > 0 : null
    case 'hambre': return !!d.sin_hambre || COMIDAS.every(([k]) => d.hambre?.[k] != null)
    case 'heces': return !!d.sin_heces || (d.heces?.length ?? 0) > 0
    case 'micciones': return d.micciones != null || d.orina_color != null
    default: return null
  }
}

/** Cubo de SAMA (0.52.0): cada síntoma del cubo y las casillas de Signos y síntomas que dicen lo mismo, por su nombre.
 *  Así no se puntúa dos veces: se marca la casilla, se pone su intensidad y el cubo la lee. Un síntoma del cubo con otro
 *  nombre no se enlaza y se sigue puntuando en SAMA. */
const CUBO_ENLACES: { sintoma: RegExp; opcion: RegExp }[] = [
  { sintoma: /nausea/, opcion: /nausea/ },
  { sintoma: /barriga|abdominal|estomago/, opcion: /dolor de estomago|dolor abdominal|dolor de barriga/ },
  { sintoma: /cara roja|sofoco|rubor/, opcion: /rubor|sofoco|cara roja/ },
]
const sinAcentos = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
/** Síntoma del cubo al que alimenta una casilla, o null. */
export function sintomaDelCubo(nombreOpcion: string, sintomas: string[]): string | null {
  const o = sinAcentos(nombreOpcion)
  for (const s of sintomas) if (CUBO_ENLACES.some((e) => e.sintoma.test(sinAcentos(s)) && e.opcion.test(o))) return s
  return null
}
/** Lo que el cubo puede leer de un día de Signos y síntomas. `v`: la mayor intensidad de sus casillas marcadas; 0 si no hay
 *  ninguna marcada; null si hay alguna marcada sin intensidad. `enlazado: false` si ese síntoma no tiene casillas. */
export function cuboDesdeSignos(d: SintDia, grupos: Grupo[], sintomas: string[]): { n: string; v: number | null; enlazado: boolean; de: string[]; ids: string[] }[] {
  return sintomas.map((n) => {
    const casillas = grupos.filter((g) => g.tipo !== 'detalle').flatMap((g) => (g.opciones ?? []).map((o) => ({ o, on: (d.sel?.[g.id] ?? []).includes(o.id) })).filter((c) => sintomaDelCubo(c.o.nombre, [n]) && (!c.o.retirada || c.on)))
    const marcadas = casillas.filter((c) => c.on)
    const fuerzas = marcadas.map((c) => d.fuerza?.[c.o.id]).filter((v): v is number => v != null)
    return { n, enlazado: casillas.length > 0, de: [...new Set(marcadas.map((c) => c.o.nombre))], ids: marcadas.map((c) => c.o.id), v: !marcadas.length ? 0 : fuerzas.length ? Math.max(...fuerzas) : null }
  })
}

/** Casillas que se pueden seguir en SAMA además de las del cubo (0.54.0): las de marcar, sin repetir nombre. */
export function casillasSeguibles(grupos: Grupo[], sintomas: string[]): { id: string; nombre: string; grupo: string }[] {
  const vistos = new Set<string>()
  return grupos.filter((g) => g.tipo === 'una' || g.tipo === 'varias').flatMap((g) => (g.opciones ?? [])
    .filter((o) => !o.retirada && !sintomaDelCubo(o.nombre, sintomas) && !vistos.has(sinAcentos(o.nombre)) && !!vistos.add(sinAcentos(o.nombre)))
    .map((o) => ({ id: o.id, nombre: o.nombre, grupo: g.nombre })))
}
/** Lo anotado hoy de una casilla seguida: `on` si está marcada en algún grupo y su intensidad, si la tiene. */
export function seguidoHoy(d: SintDia, id: string): { on: boolean; v: number | null } {
  return { on: Object.values(d.sel ?? {}).some((x) => x.includes(id)), v: d.fuerza?.[id] ?? null }
}

/** ¿Tiene el grupo algo anotado ese día? Para avisarlo en su título cuando está plegado (0.52.0). */
export function conAlgo(g: Grupo, d: SintDia): boolean {
  if ((d.sel?.[g.id]?.length ?? 0) > 0 || d.escala?.[g.id] != null) return true
  switch (g.tipo) {
    case 'hambre': return !!d.sin_hambre || COMIDAS.some(([k]) => d.hambre?.[k] != null)
    case 'heces': return !!d.sin_heces || (d.heces?.length ?? 0) > 0
    case 'micciones': return d.micciones != null || d.orina_color != null
    case 'texto': return !!d.texto?.[g.id]?.trim()
    default: return false
  }
}

/** Apartados respondidos sobre los que piden respuesta cada día. */
export function cumplimiento(grupos: Grupo[], d: SintDia) {
  const partes = grupos.map((g) => [g.nombre, respondido(g, d)] as const).filter((p): p is readonly [string, boolean] => p[1] !== null)
  const hechos = partes.filter(([, ok]) => ok).length
  return { hechos, total: partes.length, faltan: partes.filter(([, ok]) => !ok).map(([n]) => n), pct: partes.length ? hechos / partes.length : 0 }
}
export const nivel = (pct: number) => (pct >= 0.9 ? 'verde' : pct >= 0.5 ? 'amarillo' : 'rojo') as 'verde' | 'amarillo' | 'rojo'

const TIPOS: TipoGrupo[] = ['una', 'varias', 'detalle', 'escala', 'hambre', 'heces', 'micciones', 'texto']
/** Comprueba una configuración pegada a mano y la deja limpia. `null` si no vale. */
export function leerGrupos(texto: string): Grupo[] | null {
  let x: unknown
  try { x = JSON.parse(texto) } catch { return null }
  const lista = Array.isArray(x) ? x : (x as { grupos?: unknown } | null)?.grupos
  if (!Array.isArray(lista) || !lista.length) return null
  const out: Grupo[] = []
  for (const g of lista as { id?: unknown; nombre?: unknown; tipo?: unknown; neutra?: unknown; opciones?: unknown; min_txt?: unknown; max_txt?: unknown; con_escala?: unknown; pagina?: unknown }[]) {
    if (!g || typeof g.nombre !== 'string' || !g.nombre.trim()) return null
    const tipo: TipoGrupo = TIPOS.includes(g.tipo as TipoGrupo) ? (g.tipo as TipoGrupo) : 'varias'
    const id = typeof g.id === 'string' && g.id ? g.id : idLibre(g.nombre, out.map((o) => o.id))
    if (out.some((o) => o.id === id)) return null
    const opciones: Opcion[] = []
    for (const o of Array.isArray(g.opciones) ? (g.opciones as unknown[]) : []) {
      const nombre = typeof o === 'string' ? o : (o as { nombre?: unknown } | null)?.nombre
      if (typeof nombre !== 'string' || !nombre.trim()) return null
      const oid = typeof o === 'object' && o && typeof (o as { id?: unknown }).id === 'string' ? (o as { id: string }).id : idLibre(nombre, opciones.map((p) => p.id))
      opciones.push({ id: oid, nombre: nombre.trim(), ...((o as { retirada?: unknown } | null)?.retirada === true ? { retirada: true } : {}) })
    }
    if (conOpciones(tipo) && !opciones.length) return null
    const txt = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined)
    const mixto = (tipo === 'una' || tipo === 'varias') && !!g.con_escala
    const extremos = tipo === 'escala' || mixto ? { ...(mixto ? { con_escala: true } : {}), ...(txt(g.min_txt) ? { min_txt: txt(g.min_txt) } : {}), ...(txt(g.max_txt) ? { max_txt: txt(g.max_txt) } : {}) } : {}
    // Una escala conserva las opciones que tuvo el grupo: así lo ya registrado con ellas se sigue leyendo.
    out.push({ id, nombre: g.nombre.trim(), tipo, ...(conOpciones(tipo) || (tipo === 'escala' && opciones.length) ? { opciones } : {}), ...(tipo === 'varias' && g.neutra ? { neutra: true } : {}), ...extremos, ...(PAGINAS.some(([k]) => k === g.pagina) ? { pagina: g.pagina as Pagina } : {}) })
  }
  return out
}

/** Nombre legible de una opción que ya no está en los grupos (se quitó): «taquicardia_en_reposo» → «Taquicardia en reposo». */
export const nombreDeId = (id: string) => { const t = id.replace(/_\d+$/, '').replace(/_/g, ' '); return t.charAt(0).toUpperCase() + t.slice(1) }

export type Episodio = { dia: string; hora: string; grupo: string; nombre: string; tipos: string[]; gravedad: number | null; urgencias: boolean; acciones: string[]; hice: string; datos: string; previos: string[] }
/** Episodios anotados (opciones marcadas en los grupos 'detalle', como Disautonomía), en orden. */
export function episodiosDe(grupos: Grupo[], dias: { day: string; value: SintDia }[]): Episodio[] {
  return grupos.filter((g) => g.tipo === 'detalle').flatMap((g) =>
    dias.flatMap((d) => (d.value.sel?.[g.id] ?? []).flatMap((id) => {
      const xs = episodiosOpcion(d.value.det?.[g.id]?.[id])
      const nom = (t: string) => g.opciones?.find((o) => o.id === t)?.nombre ?? nombreDeId(t)
      // Una opción marcada sin detalle cuenta como un episodio. Con varios tipos, el nombre los une: «Mareos + Ansiedad».
      return (xs.length ? xs : [{} as Detalle]).map((det) => { const tipos = tiposEpisodio(id, det).map(nom); return { dia: d.day, hora: det.hora ?? '', grupo: g.nombre, nombre: tipos.join(' + '), tipos, gravedad: det.gravedad ?? null, urgencias: !!det.urgencias, acciones: det.acciones ?? [], hice: det.hice ?? '', datos: textoDetalle(det), previos: det.previos ?? [] } })
    })),
  ).sort((a, b) => (a.dia + a.hora).localeCompare(b.dia + b.hora))
}

/** Sigla de un tipo de episodio para el calendario: las iniciales de sus palabras, sin las de enlace ni lo
 *  que va entre comillas. «Disautonomía nocturna» → DN; «Ansiedad «chunguera»» → A; «Taquicardia en reposo» → TR. */
export function sigla(nombre: string) {
  const w = nombre.replace(/[«"“][^»"”]*[»"”]/g, ' ').split(/[\s()/,-]+/).filter((x) => x && !ENLACE.has(x.toLowerCase()))
  return (w.map((x) => x[0]).join('') || nombre.slice(0, 1)).toUpperCase().slice(0, 3)
}
const ENLACE = new Set(['de', 'del', 'en', 'el', 'la', 'los', 'las', 'y', 'con', 'sin', 'a', 'al', 'por', 'tras'])

/** Resumen de los episodios de un día: sus siglas (sin repetir), la gravedad más alta y si alguno acabó en ingreso. */
export function marcaDia(xs: Episodio[]) {
  const gs = xs.map((e) => e.gravedad).filter((g): g is number => g != null)
  return {
    n: xs.length,
    siglas: [...new Set(xs.flatMap((e) => e.tipos.map(sigla)))],
    nombres: [...new Set(xs.flatMap((e) => e.tipos))],
    gravedad: gs.length ? Math.max(...gs) : null,
    ingreso: xs.some((e) => e.urgencias),
  }
}

/* ---------- Test de pie: cálculos (desde la 0.26.0) ---------- */

/** Una lectura del test: minuto desde que se puso de pie (negativo = tumbada antes), y lo que se midió. */
export type LecturaTest = { min: number; etiqueta: string; fc?: number | null; pas?: number | null; pad?: number | null; sintomas?: string[]; de?: 'toma' | 'reloj' | 'sentada'
  /** Toma del test que no se hizo de pie (sentada al minuto, 0.51.0): se enseña, pero no cuenta para la subida de FC ni para las caídas de tensión. */
  noDePie?: boolean }
export type ResultadoTest = {
  basal: Medida | null
  lecturas: LecturaTest[]
  /** Subida máxima de FC de pie respecto a tumbada, y cuántas lecturas de pie llegan a +30. */
  dFc: number | null
  fcMax: number | null
  n30: number
  /** Mayor caída de tensión alta y baja en los 3 primeros minutos y después. */
  caida3: { pas: number | null; pad: number | null }
  caidaTarde: { pas: number | null; pad: number | null }
  pasMin: number | null
  sentada: TestPie['sentada']
}
const minDia = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5)) + (h.length > 5 ? Number(h.slice(6, 8)) / 60 : 0)

/**
 * Lecturas del test de pie de un día: la basal tumbada («Al levantarme»), las tomas de «Poslevantarme» con sus minutos de pie,
 * el pulso del reloj mientras estaba de pie (hasta que se sentó, o 10 minutos) y la toma ya sentada. Con eso calcula la subida
 * de FC y las caídas de tensión. Son patrones para que los valore el médico, no un diagnóstico.
 */
export function resultadoTest(d: SintDia, relojPuntos: [string, number, number][] = [], sesion: SesionTest = 'manana'): ResultadoTest {
  const S = SESIONES_TEST[sesion]
  const tp = d[S.campo] ?? null
  const xs = d.constantes ?? []
  const basal = xs.find((x) => x.momento === S.tumbada && medidaConDatos(x)) ?? null
  const tomas = xs.filter((x) => x.momento === S.dePie && x.min_de_pie && medidaConDatos(x)).sort((a, b) => a.min_de_pie! - b.min_de_pie!)
  const sentada = tp?.sentada ?? null
  const fin = sentada?.min ?? 10
  const lecturas: LecturaTest[] = []
  if (basal) lecturas.push({ min: -1, etiqueta: 'Tumbada', fc: basal.fc, pas: basal.pas, pad: basal.pad, sintomas: basal.sintomas ?? [], de: 'toma' })
  for (const t of tomas) if (t.min_de_pie! <= fin) {
    const noDePie = t.posicion === 'sentada' || t.posicion === 'tumbada'
    lecturas.push({ min: t.min_de_pie!, etiqueta: `${t.posicion === 'sentada' ? 'Sentada' : t.posicion === 'tumbada' ? 'Tumbada' : 'De pie'} ${t.min_de_pie}′`, fc: t.fc, pas: t.pas, pad: t.pad, sintomas: t.sintomas ?? [], de: 'toma', ...(noDePie ? { noDePie } : {}) })
  }
  const ini = tp?.inicio
  const reloj: LecturaTest[] = []
  if (ini) {
    const m0 = minDia(ini)
    for (const [h, , max] of relojPuntos) {
      const m = minDia(h) - m0
      if (m >= 0.5 && m <= fin + 0.01) reloj.push({ min: Math.round(m * 10) / 10, etiqueta: `Reloj ${h}`, fc: max, de: 'reloj' })
    }
  }
  if (sentada) lecturas.push({ min: sentada.min + 1, etiqueta: 'Sentada', fc: sentada.fc, pas: sentada.pas, pad: sentada.pad, sintomas: sentada.motivo ?? [], de: 'sentada' })
  const b = basal?.fc ?? null
  const dePie = [...lecturas.filter((l) => l.de === 'toma' && l.min > 0 && !l.noDePie), ...reloj]
  const fcs = dePie.map((l) => l.fc).filter((v): v is number => v != null)
  const fcMax = fcs.length ? Math.max(...fcs) : null
  const caida = (desde: number, hasta: number) => {
    const ls = lecturas.filter((l) => l.de === 'toma' && !l.noDePie && l.min > desde && l.min <= hasta)
    const ps = ls.map((l) => l.pas).filter((v): v is number => v != null), ds = ls.map((l) => l.pad).filter((v): v is number => v != null)
    return { pas: basal?.pas != null && ps.length ? basal.pas - Math.min(...ps) : null, pad: basal?.pad != null && ds.length ? basal.pad - Math.min(...ds) : null }
  }
  const pasDePie = lecturas.filter((l) => l.de === 'toma' && l.min > 0 && !l.noDePie).map((l) => l.pas).filter((v): v is number => v != null)
  return {
    basal, lecturas: [...lecturas, ...reloj].sort((p, q) => p.min - q.min),
    dFc: b != null && fcMax != null ? fcMax - b : null, fcMax,
    n30: b != null ? fcs.filter((f) => f - b >= 30).length : 0,
    caida3: caida(0, 3), caidaTarde: caida(3, 10),
    pasMin: pasDePie.length ? Math.min(...pasDePie) : null,
    sentada,
  }
}
/** ¿Cumple la caída el criterio de hipotensión ortostática (≥20 de alta o ≥10 de baja)? */
export const caidaHO = (c: { pas: number | null; pad: number | null }) => (c.pas != null && c.pas >= 20) || (c.pad != null && c.pad >= 10)

/** Tensiones del día fuera del test de pie (hoja Hipotensión, desde la 0.27.0): las fijas del día y las esporádicas. */
export type ResultadoDia = {
  /** Tomas con tensión alta, en orden de hora. */
  tomas: { hora: string; etiqueta: string; pas: number; pad: number | null }[]
  pasMin: { pas: number; hora: string; etiqueta: string } | null
  /** Tomas con la alta por debajo de 90 (o «no la capta»). */
  bajo90: number
  noCapta: number
  /** Antes y después de cada comida: caída de la alta (positiva si baja). */
  comidas: { comida: string; antes: number; despues: number; caida: number; min?: number | null }[]
}
export function resultadoDia(d: SintDia): ResultadoDia {
  const xs = (d.constantes ?? []).filter((x) => !esMomentoTest(x.momento))
  const tomas = xs.filter((x) => x.pas != null).map((x) => ({ hora: x.hora ?? '', etiqueta: etiquetaToma(x) || 'Esporádica', pas: x.pas!, pad: x.pad ?? null }))
    .sort((a, b) => a.hora.localeCompare(b.hora))
  const pasMin = tomas.reduce<ResultadoDia['pasMin']>((m, t) => (!m || t.pas < m.pas ? { pas: t.pas, hora: t.hora, etiqueta: t.etiqueta } : m), null)
  const fija = (k: Momento) => xs.find((x) => x.momento === k && x.pas != null)
  const comidas = PAREJAS_COMIDA.flatMap(([comida, a, b]) => {
    const x = fija(a), y = fija(b)
    return x && y ? [{ comida, antes: x.pas!, despues: y.pas!, caida: x.pas! - y.pas!, min: y.min_comida }] : []
  })
  return { tomas, pasMin, bajo90: tomas.filter((t) => t.pas < 90).length, noCapta: xs.filter((x) => x.ta_no_capta).length, comidas }
}

/* ── Esporádicas enviadas a Episodio (0.29.0) ─────────────────────────────────────────────── */

/** Tipos de disautonomía que se ofrecen en una esporádica, en este orden. */
const CLASES_DISAUTONOMIA: [string, string][] = [['aleatoria', 'Aleatoria'], ['nocturna', 'Nocturna'], ['madrugada', 'De madrugada'], ['postprandial', 'Postprandial']]
const sinTildes = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
/** Grupo de episodios de disautonomía de la usuaria y sus opciones aleatoria, nocturna, de madrugada (desde la 0.40.0) y postprandial (con etiqueta corta).
 *  Se buscan por el nombre en sus propios grupos; si no hay, no se ofrece nada. */
export function opcionesEnvioEpisodio(grupos: Grupo[]): { grupo: Grupo; ops: { id: string; corto: string; nombre: string }[] } | null {
  for (const g of grupos.filter((x) => x.tipo === 'detalle')) {
    const ops = CLASES_DISAUTONOMIA.flatMap(([c, corto]) => {
      const o = (g.opciones ?? []).find((y) => sinTildes(y.nombre).includes('disautonom') && sinTildes(y.nombre).includes(c))
      return o ? [{ id: o.id, nombre: o.nombre, corto }] : []
    })
    if (ops.length) return { grupo: g, ops }
  }
  return null
}
/** ¿Está el episodio sin nada anotado salvo la hora (y el plegado)? Solo esos se quitan solos. */
const episodioVacio = (e: Detalle) => Object.entries(e).every(([k, v]) => k === 'hora' || k === 'guardado' || v == null || (Array.isArray(v) && !v.length))
/** Episodio de la toma: el de su opción a la misma hora. */
export function episodioDeToma(d: SintDia, x: Medida): Detalle | null {
  const en = x.episodio_de
  if (!en) return null
  return episodiosOpcion(d.det?.[en.grupo]?.[en.opcion]).find((e) => (e.hora ?? null) === (x.hora ?? null)) ?? null
}
/** Envía la esporádica `i` a Episodio como la opción `nuevo` (o la desune con null).
 *  Crea el episodio a la hora de la toma si no lo había; al cambiar de tipo o desunir, el episodio anterior se quita
 *  solo si sigue vacío (si ya se rellenó, se conserva). La toma pasa a «Durante el episodio» (y postprandial si lo es). */
export function enviarAEpisodio(d: SintDia, i: number, nuevo: EnlaceEpisodio | null, postprandial = false): SintDia {
  const xs = d.constantes ?? []
  const x = xs[i]
  if (!x) return {}
  const det = { ...(d.det ?? {}) }
  const sel = { ...(d.sel ?? {}) }
  const hora = x.hora ?? null
  const viejo = x.episodio_de
  if (viejo) {
    const lista = episodiosOpcion(det[viejo.grupo]?.[viejo.opcion])
    const k = lista.findIndex((e) => (e.hora ?? null) === hora && episodioVacio(e))
    if (k >= 0) {
      const resto = lista.filter((_, n) => n !== k)
      const dg = { ...(det[viejo.grupo] ?? {}) }
      if (resto.length) dg[viejo.opcion] = resto
      else { delete dg[viejo.opcion]; sel[viejo.grupo] = (sel[viejo.grupo] ?? []).filter((y) => y !== viejo.opcion) }
      det[viejo.grupo] = dg
    }
  }
  let tipos = tiposDe(x)
  if (nuevo) {
    const lista = episodiosOpcion(det[nuevo.grupo]?.[nuevo.opcion])
    if (!lista.some((e) => (e.hora ?? null) === hora)) {
      det[nuevo.grupo] = { ...(det[nuevo.grupo] ?? {}), [nuevo.opcion]: [...lista, { hora }] }
      if (!(sel[nuevo.grupo] ?? []).includes(nuevo.opcion)) sel[nuevo.grupo] = [...(sel[nuevo.grupo] ?? []), nuevo.opcion]
    }
    tipos = [...tipos.filter((t) => t !== 'habitual' && t !== 'episodio'), 'episodio']
    if (postprandial && !tipos.includes('postprandial')) tipos.push('postprandial')
    tipos = TIPOS_MEDIDA.map(([k]) => k).filter((k) => tipos.includes(k))
  }
  const toma: Medida = { ...x, episodio_de: nuevo, tipo: null, tipos: tipos.length ? tipos : null }
  return { det, sel, constantes: xs.map((y, n) => (n === i ? toma : y)) }
}
/** Al cambiar la hora de una esporádica enviada a Episodio, su episodio cambia de hora con ella. */
export function moverHoraEpisodio(d: SintDia, x: Medida, nueva: string | null): SintDia {
  const en = x.episodio_de
  if (!en) return {}
  const lista = episodiosOpcion(d.det?.[en.grupo]?.[en.opcion])
  const k = lista.findIndex((e) => (e.hora ?? null) === (x.hora ?? null))
  if (k < 0) return {}
  return { det: { ...(d.det ?? {}), [en.grupo]: { ...(d.det?.[en.grupo] ?? {}), [en.opcion]: lista.map((e, n) => (n === k ? { ...e, hora: nueva } : e)) } } }
}
/** Tomas del día unidas a un episodio (misma opción y misma hora). */
export const tomasDeEpisodio = (d: SintDia, grupo: string, opcion: string, hora?: string | null) =>
  (d.constantes ?? []).filter((x) => x.episodio_de?.grupo === grupo && x.episodio_de.opcion === opcion && (x.hora ?? null) === (hora ?? null))

/* ── Náuseas enlazadas (0.29.1) ───────────────────────────────────────────────────────────── */
/** Si una opción es «Náuseas» (por id o por nombre). «Náuseas postprandiales» u otras parecidas no cuentan. */
function esNauseas(o: Opcion) { return o.id === 'nauseas' || slug(o.nombre) === 'nauseas' }
/** Grupos de chips del día (no de episodios) que tienen la opción «Náuseas», con el id de esa opción. */
function chipsNauseas(grupos: Grupo[]) {
  return grupos.filter((g) => g.tipo !== 'detalle').flatMap((g) => {
    const o = (g.opciones ?? []).find((x) => esNauseas(x) && !x.retirada)
    return o ? [{ g, id: o.id }] : []
  })
}
/** Episodios del día (de las opciones marcadas en los grupos de episodios), con su sitio para poder cambiarlos. */
function episodiosDelDia(grupos: Grupo[], d: SintDia) {
  return grupos.filter((g) => g.tipo === 'detalle').flatMap((g) =>
    (d.sel?.[g.id] ?? []).flatMap((o) => episodiosOpcion(d.det?.[g.id]?.[o]).map((x, i) => ({ g: g.id, o, i, x }))))
}
/**
 * «Náuseas» está en tres sitios: el grupo Digestión, el grupo «Ehlers-Danlos y compresiones» y el sí/no de cada episodio.
 * Recibe el día antes y después de un cambio y devuelve el día con los tres de acuerdo:
 * - Se marca en un grupo o en un episodio → se marca en los grupos que la tengan, y en el episodio si ese día hay uno solo.
 * - Se desmarca en un grupo → se desmarca en los demás grupos, y en el episodio si hay uno solo.
 * - Se quita en un episodio → se desmarca en los grupos solo si ningún otro episodio del día la tiene.
 * Con varios episodios, marcar el grupo no toca ninguno: se marca a mano en el que fue.
 */
export function enlazarNauseas(antes: SintDia, despues: SintDia, grupos: Grupo[]): SintDia {
  const chips = chipsNauseas(grupos)
  const tiene = (d: SintDia, c: { g: Grupo; id: string }) => (d.sel?.[c.g.id] ?? []).includes(c.id)
  const epA = episodiosDelDia(grupos, antes)
  const epD = episodiosDelDia(grupos, despues)
  const clave = (e: { g: string; o: string; i: number }) => `${e.g}|${e.o}|${e.i}`
  const previo = new Map(epA.map((e) => [clave(e), e.x.nauseas === true]))
  const chipSube = chips.some((c) => !tiene(antes, c) && tiene(despues, c))
  const chipBaja = chips.some((c) => tiene(antes, c) && !tiene(despues, c))
  // Si se ha creado o quitado un episodio, los sitios se mueven: solo cuentan los cambios de los grupos.
  const mismos = epA.length === epD.length
  const epSube = mismos && epD.some((e) => e.x.nauseas === true && !previo.get(clave(e)))
  const epBaja = mismos && epD.some((e) => e.x.nauseas !== true && previo.get(clave(e)) === true)
  let objetivo: boolean | null = null
  if (chipSube || epSube) objetivo = true
  else if (chipBaja) objetivo = false
  else if (epBaja && !epD.some((e) => e.x.nauseas === true)) objetivo = false
  if (objetivo == null) return despues

  const sel = { ...(despues.sel ?? {}) }
  for (const c of chips) {
    const act = sel[c.g.id] ?? []
    if (act.includes(c.id) !== objetivo) sel[c.g.id] = alternar(c.g, act, c.id)
  }
  let det = despues.det
  // El episodio solo se toca desde los grupos, y solo si es el único del día.
  if ((chipSube || chipBaja) && !epSube && !epBaja && epD.length === 1 && (epD[0].x.nauseas === true) !== objetivo) {
    const e = epD[0]
    const xs = episodiosOpcion(det?.[e.g]?.[e.o]).map((x, k) => (k === e.i ? { ...x, nauseas: objetivo } : x))
    det = { ...(det ?? {}), [e.g]: { ...(det?.[e.g] ?? {}), [e.o]: xs } }
  }
  return { ...despues, sel, det }
}

/** Una reacción al comer (desde la 0.33.0). Pensado para ver patrones de alimentos y de aparatos afectados. */
export type Reaccion = {
  /** Hora a la que empezó lo que notaste. */
  hora?: string | null
  /** Qué comiste o bebiste, con tus palabras. */
  comida?: string | null
  /** Cuánto después de comer empezó (clave de `REACCION_TRAS`). */
  tras?: string | null
  /** Signos y síntomas marcados (ids de `REACCION_SINTOMAS`). */
  sintomas?: string[] | null
  /** Otros signos y síntomas, con tus palabras. */
  otros?: string | null
  intensidad?: number | null
  duracion?: Tiempo | null
  /** Qué hice o qué tomé (antihistamínico, tumbarme…) y si mejoró. */
  hice?: string | null
  notas?: string | null
  /** Plegada con «Guardar»; solo afecta a cómo se ve. */
  guardado?: boolean | null
}
export const REACCION_TRAS: [string, string][] = [
  ['15', 'menos de 15 min'], ['30', '15–30 min'], ['60', '30–60 min'], ['120', '1–2 h'], ['240', '2–4 h'], ['mas', 'más de 4 h'],
]
/** Signos y síntomas por aparato. Agrupados así porque los criterios de activación mastocitaria
 *  piden síntomas en dos o más aparatos a la vez. */
export const REACCION_APARATOS: { id: string; nombre: string; ico: string; sintomas: [string, string][] }[] = [
  { id: 'piel', nombre: 'Piel', ico: '🌺', sintomas: [['rubor', 'Rubor o enrojecimiento'], ['sofoco', 'Sofoco o calor'], ['picor', 'Picor'], ['habones', 'Habones (ronchas)'], ['dermografismo', 'Dermografismo'], ['hinchazon_cara', 'Hinchazón de labios o párpados']] },
  { id: 'digestivo', nombre: 'Digestivo', ico: '🫃', sintomas: [['dolor_abdominal', 'Dolor abdominal o cólico'], ['nauseas', 'Náuseas'], ['vomitos', 'Vómitos'], ['diarrea', 'Diarrea o urgencia'], ['hinchazon', 'Hinchazón o gases'], ['reflujo', 'Ardor o reflujo'], ['picor_boca', 'Picor en boca o garganta']] },
  { id: 'cardio', nombre: 'Cardiovascular', ico: '🫀', sintomas: [['taquicardia', 'Taquicardia o palpitaciones'], ['mareo', 'Mareo'], ['presincope', 'Sensación de desmayo'], ['hipotension', 'Tensión baja']] },
  { id: 'respiratorio', nombre: 'Respiratorio', ico: '🫁', sintomas: [['congestion', 'Congestión o goteo nasal'], ['estornudos', 'Estornudos'], ['carraspeo', 'Carraspeo o garganta cerrada'], ['falta_aire', 'Falta de aire o pitos']] },
  { id: 'neuro', nombre: 'Neurológico y general', ico: '🧠', sintomas: [['cefalea', 'Dolor de cabeza'], ['niebla', 'Niebla mental'], ['ansiedad', 'Ansiedad o sensación de alarma'], ['fatiga', 'Cansancio brusco'], ['frio', 'Escalofríos o frío']] },
]
export const REACCION_SINTOMAS: [string, string][] = REACCION_APARATOS.flatMap((a) => a.sintomas)
/** Señales de alarma: con ellas, urgencias (112) sin esperar. */
export const REACCION_ALARMA = ['falta_aire', 'carraspeo', 'hinchazon_cara', 'presincope']
/** Aparatos afectados en una reacción. */
export const aparatosDe = (r: Reaccion) => REACCION_APARATOS.filter((a) => a.sintomas.some(([k]) => (r.sintomas ?? []).includes(k)))
/** Una reacción en una línea, para resúmenes e informes. */
export function textoReaccion(r: Reaccion): string {
  const nombres = (r.sintomas ?? []).map((k) => REACCION_SINTOMAS.find(([x]) => x === k)?.[1] ?? k)
  return [
    r.hora,
    r.comida && `tras ${r.comida}`,
    r.tras && `(${REACCION_TRAS.find(([k]) => k === r.tras)?.[1] ?? r.tras} después)`,
    nombres.length && nombres.join(', ').toLowerCase(),
    r.otros,
    r.intensidad != null && `intensidad ${r.intensidad}/10`,
    textoTiempo(r.duracion) && `duró ${textoTiempo(r.duracion)}`,
  ].filter(Boolean).join(' · ') || 'sin datos'
}

/** Minutos de margen para buscar el pulso del reloj de una tensión del reloj (0.40.3). */
export const FC_TA_MIN = 5

/** Tensiones del reloj de un día, cada una con su pulso: el que trae, o la lectura de pulso del reloj más cercana (±5 min). */
export function tensionesRelojConPulso(reloj: { ta?: { hora: string; pas: number; pad: number; fc?: number }[]; fc_puntos?: [string, number, number][] } | null) {
  const puntos = reloj?.fc_puntos ?? []
  return (reloj?.ta ?? []).map((t) => {
    if (t.fc != null) return t
    const m = minHM(t.hora)
    const c = puntos.filter(([h]) => Math.abs(minHM(h) - m) <= FC_TA_MIN).sort((a, b) => Math.abs(minHM(a[0]) - m) - Math.abs(minHM(b[0]) - m))[0]
    return c ? { ...t, fc: c[1] } : t
  })
}

/** Pone el pulso del reloj en las tomas sin FC que vienen de una tensión del reloj (guardadas desde el reloj o tecleadas con
 *  las mismas cifras a ±5 min). No toca un pulso ya escrito. Devuelve las tomas nuevas, o null si no cambia nada. */
export function completarPulsos(xs: Medida[], reloj: Parameters<typeof tensionesRelojConPulso>[0]): Medida[] | null {
  const ta = tensionesRelojConPulso(reloj).filter((t) => t.fc != null)
  if (!ta.length) return null
  let cambia = false
  const nuevas = xs.map((x) => {
    if (x.fc != null) return x
    const t = ta.find((r) => x.de_reloj === r.hora || (x.hora && x.pas === r.pas && x.pad === r.pad && Math.abs(minHM(x.hora) - minHM(r.hora)) <= 5))
    if (!t) return x
    cambia = true
    return { ...x, fc: t.fc, fc_de_reloj: true }
  })
  return cambia ? nuevas : null
}
