/**
 * Semáforo de histamina (desde la 0.34.0). Catálogo genérico de alimentos por contenido de histamina, cruzado
 * de listas habituales de dieta baja en histamina (sin datos personales). Lo que la usuaria reclasifica o añade
 * se guarda en sus ajustes (`NutriCfg.histamina`) y manda sobre este catálogo.
 *
 * Regla del semáforo: los alimentos muy bajos y bajos no cuentan. Cuenta cada alimento «con histamina»
 * (zona gris o alto) y cada marca de riesgo de la toma (sobras, conserva, descongelado en nevera).
 * 0 → verde · 1 → amarillo · 2 o más → rojo. Igual para cada toma y para el día entero.
 *
 * Desde la 0.42.0 las tomas se registran con la báscula (`bascula.ts`) y el semáforo va por puntos: ámbar 1, rojo 3.
 * Toma: 0 verde · 1 amarillo · 2 o más rojo. Día: ver `colorDia`. Son cortes orientativos, no validados; los días
 * anteriores conservan la regla de antes.
 */
import type { NutriCfg, NutriDia, TomaDef, TomaDia } from './logica'
import { hecha, tomasDe } from './logica'
import { LUZ, PUNTOS, TECLAS, type Luz } from './bascula'

/** mb muy baja · b baja · g zona gris (las fuentes no coinciden) · a alta (evitar). */
export type ClaseH = 'mb' | 'b' | 'g' | 'a'
export const CLASES_H: [ClaseH, string][] = [['mb', 'Muy baja'], ['b', 'Baja'], ['g', 'Zona gris'], ['a', 'Alta']]
export const cuentaH = (c: ClaseH) => c === 'g' || c === 'a'
export type ColorH = 'verde' | 'amarillo' | 'rojo'
export const colorDe = (n: number): ColorH => (n === 0 ? 'verde' : n === 1 ? 'amarillo' : 'rojo')
export const NOMBRE_COLOR: { [k in ColorH]: string } = { verde: 'Verde', amarillo: 'Amarillo', rojo: 'Rojo' }

/** Marcas de riesgo de una toma: suben el riesgo aunque el alimento sea bajo. */
export const MARCAS_H: [string, string][] = [
  ['sobras', 'Sobras de carne, pescado o queso'],
  ['conserva', 'Conserva, ahumado o fermentado'],
  ['descongelado', 'Descongelado en la nevera'],
]

/** Catálogo: alimento (en singular, sin tildes) y su clase. Las entradas de varias palabras ganan a las de una. */
const CATALOGO: [string, ClaseH][] = [
  // Carnes y pescados frescos
  ...(['pollo', 'pavo', 'ternera', 'cordero', 'conejo', 'merluza', 'lenguado', 'bacalao', 'rape', 'abadejo', 'dorada', 'lubina', 'gallo', 'besugo', 'pargo', 'yema', 'yema de huevo'] as const).map((x) => [x, 'mb'] as [string, ClaseH]),
  ['huevo', 'b'], ['trucha', 'b'],
  ['proteína de guisante', 'mb'], ['cabrito', 'mb'], ['pato', 'mb'], ['codorniz', 'mb'], ['potro', 'mb'],
  // Las listas no coinciden: zona gris.
  ['cerdo', 'g'], ['cochinillo', 'g'], ['lechón', 'g'], ['víscera', 'g'], ['hígado', 'g'], ['riñón', 'g'], ['molleja', 'g'], ['jabalí', 'g'], ['ciervo', 'g'], ['venado', 'g'], ['perdiz', 'g'], ['caza', 'g'],
  ['carne madurada', 'a'], ['chuletón', 'a'],
  ['pescado azul', 'a'], ['atún', 'a'], ['salmón', 'a'], ['sardina', 'a'], ['caballa', 'a'], ['boquerón', 'a'], ['anchoa', 'a'], ['bonito', 'a'], ['pez espada', 'a'], ['emperador', 'a'],
  ['marisco', 'a'], ['gamba', 'a'], ['langostino', 'a'], ['mejillón', 'a'],
  ['embutido', 'a'], ['jamón', 'a'], ['chorizo', 'a'], ['salchichón', 'a'], ['fuet', 'a'], ['morcilla', 'a'], ['butifarra', 'a'], ['sobrasada', 'a'], ['longaniza', 'a'], ['lacón', 'a'], ['torrezno', 'a'], ['cecina', 'a'], ['fiambre', 'a'], ['salchicha', 'a'], ['bacon', 'a'], ['carne picada', 'a'],
  // Lácteos
  ['queso fresco', 'b'], ['requesón', 'b'], ['cottage', 'b'], ['ricotta', 'b'], ['mozzarella', 'b'], ['burrata', 'b'], ['mascarpone', 'b'], ['skyr', 'b'], ['yogur de cabra', 'b'], ['yogur de oveja', 'b'], ['cuajada', 'b'], ['yogur de coco', 'b'],
  ['queso curado', 'a'], ['queso semicurado', 'a'], ['parmesano', 'a'], ['queso azul', 'a'], ['roquefort', 'a'], ['manchego', 'a'], ['emmental', 'a'], ['gouda', 'a'], ['kefir', 'a'],
  // Cereales, tubérculos, legumbres
  ...(['arroz', 'trigo sarraceno', 'sarraceno', 'quinoa', 'mijo', 'amaranto', 'avena', 'boniato', 'yuca'] as const).map((x) => [x, 'mb'] as [string, ClaseH]),
  ['teff', 'b'], ['sorgo', 'b'], ['maíz', 'b'], ['patata', 'b'], ['guisante', 'b'], ['lenteja roja', 'b'], ['azuki', 'b'],
  ['soja', 'a'], ['tofu', 'a'], ['tempeh', 'a'], ['miso', 'a'], ['garbanzo', 'a'], ['alubia', 'a'], ['judía blanca', 'a'], ['cacahuete', 'a'],
  // Verduras
  ...(['calabacín', 'calabaza', 'zanahoria', 'pepino', 'chirivía', 'nabo', 'rábano', 'rabanito', 'remolacha', 'cebolla', 'chalota', 'puerro', 'ajo', 'apio', 'hinojo', 'lechuga', 'canónigo', 'rucula', 'endivia', 'escarola', 'berro', 'coliflor', 'brócoli', 'coles de bruselas', 'col', 'lombarda', 'kale', 'pak choi', 'bimi', 'alcachofa', 'espárrago', 'judía verde', 'germinado', 'verdura', 'verdurita'] as const).map((x) => [x, 'mb'] as [string, ClaseH]),
  ['pimiento', 'b'], ['seta', 'b'], ['shiitake', 'b'], ['champiñón', 'b'],
  ['espinaca', 'g'], ['acelga', 'g'],
  ['tomate', 'a'], ['berenjena', 'a'], ['aguacate', 'a'], ['chucrut', 'a'], ['encurtido', 'a'], ['pepinillo', 'a'], ['aceituna', 'a'], ['alcaparra', 'a'],
  // Frutas
  ...(['manzana', 'pera', 'arándano', 'mora', 'uva', 'melón', 'mango', 'lichi', 'granada', 'higo', 'melocotón', 'albaricoque', 'nectarina', 'cereza', 'grosella', 'compota de manzana'] as const).map((x) => [x, 'mb'] as [string, ClaseH]),
  ['plátano verde', 'b'], ['plátano macho', 'b'], ['ciruela', 'b'], ['pitaya', 'b'],
  ['papaya', 'g'], ['limón', 'g'], ['lima', 'g'],
  ['plátano', 'a'], ['fresa', 'a'], ['frambuesa', 'a'], ['frutos rojos', 'a'], ['naranja', 'a'], ['mandarina', 'a'], ['pomelo', 'a'], ['kiwi', 'a'], ['piña', 'a'], ['fruta madura', 'a'],
  // Frutos secos, semillas y grasas
  ...(['coco', 'leche de coco', 'coco rallado', 'crema de coco', 'aove', 'aceite de oliva', 'aceite de coco', 'ghee', 'aceite de lino', 'mct'] as const).map((x) => [x, 'mb'] as [string, ClaseH]),
  ...(['macadamia', 'nueces de macadamia', 'pistacho', 'avellana', 'almendra', 'castaña', 'piñón', 'sésamo', 'tahini', 'tahina', 'pipa', 'pipas de calabaza', 'semillas de calabaza', 'chia', 'lino', 'cáñamo', 'amapola', 'semilla', 'frutos secos'] as const).map((x) => [x, 'b'] as [string, ClaseH]),
  ['nuez', 'g'], ['nueces', 'g'], ['anacardo', 'g'],
  // Hierbas, especias y condimentos
  ...(['perejil', 'cilantro', 'albahaca', 'tomillo', 'romero', 'orégano', 'menta', 'laurel', 'hierbas provenzales', 'hierba', 'cúrcuma', 'comino', 'jengibre', 'sal'] as const).map((x) => [x, 'mb'] as [string, ClaseH]),
  ['pimienta negra', 'b'], ['pimienta', 'b'], ['canela', 'b'], ['ajo en polvo', 'b'],
  ['vinagre de manzana', 'g'], ['algarroba', 'g'], ['garam masala', 'g'],
  ['chile', 'a'], ['cayena', 'a'], ['guindilla', 'a'], ['tabasco', 'a'], ['pimentón', 'a'], ['curry', 'a'], ['pimienta de jamaica', 'a'], ['cardamomo', 'a'], ['clavo', 'a'], ['nuez moscada', 'a'], ['mostaza', 'a'], ['jengibre molido', 'a'],
  ['vinagre', 'a'], ['salsa de soja', 'a'], ['tamari', 'a'], ['ketchup', 'a'], ['mayonesa', 'a'], ['alioli', 'a'], ['levadura', 'a'],
  // Bebidas y dulces
  ...(['agua', 'infusión', 'manzanilla', 'tila', 'rooibos', 'bebida de arroz', 'bebida de almendra', 'bebida de coco', 'bebida de avena', 'horchata', 'caldo de pollo', 'caldo', 'miel', 'stevia'] as const).map((x) => [x, 'mb'] as [string, ClaseH]),
  ['agua con gas', 'b'], ['descafeinado', 'b'], ['té blanco', 'b'], ['panela', 'b'], ['miel cruda', 'b'],
  ['caldo de huesos', 'a'], ['café', 'a'], ['té negro', 'a'], ['té verde', 'a'], ['mate', 'a'], ['chocolate', 'a'], ['cacao', 'a'], ['vino', 'a'], ['cerveza', 'a'], ['cava', 'a'], ['alcohol', 'a'], ['kombucha', 'a'], ['refresco', 'a'], ['cola', 'a'],
  // Formas de preparar o conservar
  ['conserva', 'a'], ['enlatado', 'a'], ['ahumado', 'a'], ['curado', 'a'], ['fermentado', 'a'], ['marinado', 'a'], ['rebozado', 'a'], ['frito', 'a'], ['precocinado', 'a'],
]

/** Formas de preparar o conservar: cuentan solo si en la toma no hay ya un alimento con histamina
 *  (en «salmón ahumado» cuenta el salmón, no los dos). */
const PREPARACION = new Set(['conserva', 'enlatado', 'ahumado', 'curado', 'fermentado', 'marinado', 'rebozado', 'frito', 'precocinado'])

/** Texto en minúsculas, sin tildes y con espacios simples. */
export function normH(t: string) {
  return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim()
}
/** Forma de buscar un alimento: admite plural («canónigos», «nueces», «judías verdes»). */
function patron(clave: string) {
  const partes = clave.split(' ').map((w) => (w.endsWith('z') ? w.slice(0, -1) + '(?:z|ces)' : w + '(?:s|es)?'))
  return new RegExp('(?:^| )' + partes.join(' ') + '(?= |$)', 'g')
}

export type AlimentoH = { nombre: string; clase: ClaseH; propio: boolean }

/** Catálogo con los cambios de la usuaria (sus clases mandan y sus alimentos nuevos se añaden), de más palabras a menos. */
export function catalogo(cfg: NutriCfg | null | undefined): { clave: string; nombre: string; clase: ClaseH; propio: boolean; re: RegExp }[] {
  const propios = cfg?.histamina ?? {}
  const mapa = new Map<string, { nombre: string; clase: ClaseH; propio: boolean }>()
  for (const [k, c] of CATALOGO) mapa.set(normH(k), { nombre: k, clase: c, propio: false })
  for (const [k, c] of Object.entries(propios)) if (c) mapa.set(normH(k), { nombre: mapa.get(normH(k))?.nombre ?? k, clase: c, propio: true })
  return [...mapa.entries()]
    .sort((a, b) => b[0].split(' ').length - a[0].split(' ').length || b[0].length - a[0].length)
    .map(([clave, v]) => ({ clave, ...v, re: patron(clave) }))
}

/** Alimentos reconocidos en un texto, sin repetir. Cada trozo del texto cuenta una sola vez (gana la entrada más larga). */
export function leerH(texto: string, cat: ReturnType<typeof catalogo>): AlimentoH[] {
  let t = ' ' + normH(texto) + ' '
  const out: AlimentoH[] = []
  for (const e of cat) {
    e.re.lastIndex = 0
    if (!e.re.test(t)) continue
    if (!out.some((x) => x.nombre === e.nombre)) out.push({ nombre: e.nombre, clase: e.clase, propio: e.propio })
    e.re.lastIndex = 0
    t = t.replace(e.re, ' · ')
  }
  return out
}

export type Luces = { [k in Luz]: number }
const puntosDe = (l: Luces) => l.amarillo * PUNTOS.amarillo + l.rojo * PUNTOS.rojo
/** Color del día con la báscula: rojo desde 5 puntos; amarillo desde 3 o con alguna toma en rojo. Un solo alimento rojo
 *  (3 puntos) deja el día en amarillo (0.45.0): si no, algo tomado a diario pondría todos los días en rojo. */
export const colorDia = (l: Luces, algunaTomaRoja: boolean): ColorH => {
  const p = puntosDe(l)
  return p >= 5 ? 'rojo' : p >= 3 || algunaTomaRoja ? 'amarillo' : 'verde'
}

export type TomaH = {
  /** Lo que se ha leído: lo escrito en «Otro» o los platos que tocaban (sin los postres no tomados). */
  alimentos: AlimentoH[]
  marcas: string[]
  /** Alimentos con histamina y marcas: lo que cuenta para el semáforo. */
  conH: string[]
  color: ColorH
  /** Cuántos alimentos hay de cada luz y puntos que suman (ámbar 1, rojo 3). */
  luces: Luces
  puntos: number
  /** Registrada con la báscula. */
  bascula: boolean
  /** Hay algo que leer (platos o «Otro»). */
  hay: boolean
}

/** Histamina de una toma: de lo escrito en «Otro» si lo hay (sustituye a lo del menú) o de los platos que tocaban. */
export function tomaH(cfg: NutriCfg, t: TomaDef, x: TomaDia | undefined, platos: { id: string; nombre: string }[], cat = catalogo(cfg)): TomaH {
  if (x?.alim?.length) {
    const teclas = x.alim.flatMap((a) => TECLAS.get(a.id) ?? [])
    const escritos = x.otro?.trim() ? leerH(x.otro, cat) : []
    const marcas = (x.hist ?? []).map((k) => MARCAS_H.find(([m]) => m === k)?.[1] ?? k)
    const luces: Luces = { verde: 0, amarillo: marcas.length, rojo: 0 }
    for (const k of teclas) luces[LUZ[k.clase]]++
    for (const a of escritos) luces[a.clase === 'a' ? 'rojo' : a.clase === 'g' ? 'amarillo' : 'verde']++
    const puntos = puntosDe(luces)
    return {
      alimentos: escritos, marcas, luces, puntos, bascula: true, hay: true, color: colorDe(puntos),
      conH: [...teclas.filter((k) => LUZ[k.clase] !== 'verde').map((k) => k.nombre.toLowerCase()), ...escritos.filter((a) => cuentaH(a.clase)).map((a) => a.nombre), ...marcas.map((m) => m.toLowerCase())],
    }
  }
  const otro = x?.otro?.trim()
  const textos = otro ? [otro] : platos.filter((p, i) => !(t.postre && i > 0 && x?.postre?.[p.id] === 'no')).map((p) => p.nombre)
  const alimentos: AlimentoH[] = []
  for (const tx of textos) for (const a of leerH(tx, cat)) if (!alimentos.some((y) => y.nombre === a.nombre)) alimentos.push(a)
  const marcas = (x?.hist ?? []).map((k) => MARCAS_H.find(([m]) => m === k)?.[1] ?? k)
  const conAlimento = alimentos.filter((a) => cuentaH(a.clase))
  const hayAlimento = conAlimento.some((a) => !PREPARACION.has(normH(a.nombre)))
  const conH = [...conAlimento.filter((a) => !hayAlimento || !PREPARACION.has(normH(a.nombre))).map((a) => a.nombre), ...marcas.map((m) => m.toLowerCase())]
  const luces: Luces = { verde: alimentos.filter((a) => !cuentaH(a.clase)).length, amarillo: marcas.length, rojo: 0 }
  for (const a of conAlimento) if (conH.includes(a.nombre)) luces[a.clase === 'a' ? 'rojo' : 'amarillo']++
  return { alimentos, marcas, conH, color: colorDe(conH.length), luces, puntos: puntosDe(luces), bascula: false, hay: textos.length > 0 }
}

export type DiaH = { color: ColorH; luces: Luces; conH: { toma: string; que: string }[]; tomas: number; porToma: { [id: string]: TomaH } }

/** Histamina del día: solo cuentan las tomas registradas como hechas (o anotadas). `platosDeToma` da lo que tocaba
 *  en cada toma si no se guardó al registrarla. */
export function diaH(cfg: NutriCfg, d: NutriDia, platosDeToma: (t: TomaDef) => { id: string; nombre: string }[]): DiaH {
  const cat = catalogo(cfg)
  const conH: DiaH['conH'] = []
  const porToma: DiaH['porToma'] = {}
  const luces: Luces = { verde: 0, amarillo: 0, rojo: 0 }
  let tomas = 0, bascula = false, tomaRoja = false
  for (const t of tomasDe(cfg, d)) {
    const x = d.tomas?.[t.id]
    if (!x || x.estado === 'no' || !hecha(x)) continue
    const guardados = x.nombres?.map((nombre, i) => ({ id: x.platos?.[i] ?? nombre, nombre }))
    const h = tomaH(cfg, t, x, guardados?.length ? guardados : x.estado ? platosDeToma(t) : [], cat)
    porToma[t.id] = h
    tomas++
    for (const k of ['verde', 'amarillo', 'rojo'] as const) luces[k] += h.luces[k]
    bascula ||= h.bascula
    tomaRoja ||= h.color === 'rojo'
    for (const q of h.conH) conH.push({ toma: t.nombre, que: q })
  }
  return { color: bascula ? colorDia(luces, tomaRoja) : colorDe(conH.length), luces, conH, tomas, porToma }
}

/** Hora (minutos) en la que termina una toma: el fin si lo tiene, si no el inicio. */
export const finToma = (x?: TomaDia) => {
  const h = x?.fin || x?.ini
  const m = /^(\d{1,2}):(\d{2})$/.exec(h ?? '')
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}
