/**
 * Báscula de la histamina (desde la 0.42.0): las teclas que se tocan para registrar cada toma. Catálogo genérico,
 * sin datos personales. La clase dice cuánto pesa en el semáforo; `al` enlaza con `alimentos.ts` para estimar la
 * proteína y las kilocalorías de una ración casera.
 */
import { ALIMENTOS, type Alimento } from './alimentos'

/** muy: muy baja · baja: ámbar (dos opiniones o en reintroducción) · gris: las fuentes no coinciden · no: alta o liberadora. */
export type ClaseB = 'muy' | 'baja' | 'gris' | 'no'
export interface Tecla {
  id: string
  n: number | null
  emo: string
  nombre: string
  clase: ClaseB
  /** Cantidad orientativa y observación, como en la báscula. */
  med?: string
  obs?: string
  /** Alimento de `alimentos.ts`; sin él, no aporta proteína apreciable. */
  al?: Alimento
  /** Proteína y kcal propias, cuando la ración no es la de `alimentos.ts`. */
  propio?: { p: number; k: number; u: string }
  /** No se puede estimar su proteína (depende de qué sea). */
  sinEstimar?: boolean
}
export interface Pasillo { id: string; ico: string; nombre: string; nota?: string; teclas: Tecla[] }

const POR_ID = new Map(ALIMENTOS.map((a) => [a.id, a]))
type Fila = [id: string, emo: string, nombre: string, clase: ClaseB, al?: string, extra?: { med?: string; obs?: string }]
/** Teclas añadidas después: van sin número, para que los demás sigan siendo los de la báscula original. */
const NUEVAS = new Set(['queso_coco', 'caldo_huesos', 'ajo_negro', 'yogur_coco', 'cabrito', 'pato', 'codorniz', 'potro', 'cerdo', 'cochinillo', 'visceras', 'caza', 'carne_madurada', 'proteina_guisante', 'crema_fs', 'canamo', 'nata_coco'])
let cuenta = 0
const teclas = (filas: Fila[], numerar = true): Tecla[] => filas.map(([id, emo, nombre, clase, al, extra]) => ({
  id, emo, nombre, clase, n: numerar && !NUEVAS.has(id) ? ++cuenta : null, ...extra,
  ...(al === '?' ? { sinEstimar: true } : al ? { al: POR_ID.get(al) } : {}),
}))

export const PASILLOS: Pasillo[] = [
  { id: 'carnes', ico: '🍗', nombre: 'Carnes y aves', nota: 'Siempre muy frescas o congeladas al momento.', teclas: teclas([
    ['pollo', '🍗', 'Pollo', 'muy', 'pollo', { obs: 'sin piel' }], ['pavo', '🦃', 'Pavo', 'muy', 'pavo'], ['ternera', '🥩', 'Ternera', 'muy', 'ternera'],
    ['cordero', '🐑', 'Cordero', 'muy', 'cordero'], ['conejo', '🐇', 'Conejo', 'muy', 'conejo'],
    // Desde la 0.67.0. Cerdo, vísceras y caza van en ámbar: las listas no coinciden (unas los dan por aptos si son
    // frescos y otras los desaconsejan).
    ['cabrito', '🐐', 'Cabrito', 'muy'], ['pato', '🦆', 'Pato', 'muy'], ['codorniz', '🐦', 'Codorniz', 'muy', 'codorniz'], ['potro', '🐎', 'Potro', 'muy'],
    ['cerdo', '🐖', 'Cerdo fresco', 'gris', 'cerdo', { med: 'lomo, solomillo, costilla, secreto, panceta', obs: 'las listas no coinciden' }],
    ['cochinillo', '🐷', 'Cochinillo', 'gris', undefined, { obs: 'es cerdo: las listas no coinciden' }],
    ['visceras', '🫀', 'Vísceras', 'gris', undefined, { med: 'hígado, corazón, riñón', obs: 'solo muy frescas; las listas no coinciden' }],
    ['caza', '🦌', 'Caza', 'gris', undefined, { med: 'ciervo, jabalí, perdiz', obs: 'según lo que haya reposado' }],
  ]) },
  { id: 'pescados', ico: '🐟', nombre: 'Pescados', nota: 'Pescado blanco del día y eviscerado, o congelado reciente.', teclas: teclas([
    ['merluza', '🐟', 'Merluza', 'muy', 'merluza'], ['lenguado', '🐟', 'Lenguado', 'muy', 'merluza'], ['bacalao', '🐟', 'Bacalao fresco', 'muy', 'merluza'],
    ['rape', '🐟', 'Rape', 'muy', 'merluza'], ['dorada', '🐟', 'Dorada', 'muy', 'dorada'], ['lubina', '🐟', 'Lubina', 'muy', 'lubina'],
    ['abadejo', '🐟', 'Abadejo', 'muy', 'merluza'], ['gallo', '🐟', 'Gallo', 'muy', 'merluza'], ['besugo', '🐟', 'Besugo', 'muy', 'dorada'],
    ['trucha', '🐠', 'Trucha', 'baja', 'trucha', { obs: '¿blanco o azul?' }],
  ]) },
  { id: 'huevos', ico: '🥚', nombre: 'Huevos y lácteos', teclas: teclas([
    ['yema', '🍳', 'Yema', 'muy', undefined, { obs: 'bien cocinada' }], ['huevo', '🥚', 'Huevo entero', 'baja', 'huevo', { obs: 'clara bien cuajada' }],
    ['queso_fresco', '🧀', 'Queso fresco cabra u oveja', 'baja', 'queso_fresco', { med: 'poca cantidad' }], ['requeson', '🧀', 'Requesón, cottage, ricotta', 'baja', 'requeson', { med: 'poca cantidad' }],
    ['mozzarella', '🧀', 'Mozzarella, burrata', 'baja', 'queso_fresco', { med: 'poca cantidad' }], ['yogur', '🥛', 'Yogur cabra u oveja, skyr', 'baja', 'yogur', { med: 'poca cantidad' }],
    ['queso_coco', '🥥', 'Queso de coco', 'baja', undefined, { obs: 'mira la etiqueta' }],
    ['yogur_coco', '🥥', 'Yogur de coco', 'baja', 'yogur_coco', { obs: 'mira la etiqueta' }],
  ]) },
  { id: 'cereales', ico: '🍚', nombre: 'Cereales', teclas: teclas([
    ['arroz', '🍚', 'Arroz blanco y basmati', 'muy', 'arroz'], ['sarraceno', '🌾', 'Trigo sarraceno', 'muy', 'cereal_cocido'], ['quinoa', '🌾', 'Quinoa', 'muy', 'quinoa'],
    ['mijo', '🌾', 'Mijo', 'muy', 'cereal_cocido'], ['amaranto', '🌾', 'Amaranto', 'muy', 'cereal_cocido'], ['avena', '🥣', 'Avena sin gluten', 'muy', 'avena'],
    ['maiz', '🌽', 'Maíz no envasado', 'baja', 'maiz'], ['teff', '🌾', 'Teff, sorgo', 'baja', 'cereal_cocido'],
  ]) },
  { id: 'tuberculos', ico: '🍠', nombre: 'Tubérculos', teclas: teclas([
    ['boniato', '🍠', 'Boniato', 'muy', 'boniato'], ['yuca', '🍠', 'Yuca', 'muy', 'yuca'], ['patata', '🥔', 'Patata y patata morada', 'baja', 'patata', { obs: 'dos opiniones' }],
    ['platano_macho', '🍌', 'Plátano macho', 'baja', 'yuca', { med: 'poco maduro', obs: 'dos opiniones' }], ['tupinambo', '🫚', 'Tupinambo', 'baja', 'patata'],
  ]) },
  { id: 'verduras', ico: '🥦', nombre: 'Verduras', teclas: teclas([
    ['calabacin', '🥒', 'Calabacín', 'muy', 'calabacin'], ['calabaza', '🎃', 'Calabaza', 'muy', 'calabaza'], ['zanahoria', '🥕', 'Zanahoria', 'muy', 'zanahoria'],
    ['pepino', '🥒', 'Pepino', 'muy', 'pepino'], ['chirivia', '🥕', 'Chirivía', 'muy', 'zanahoria'], ['nabo', '🔴', 'Nabo, rábano', 'muy', 'pepino'],
    ['remolacha', '🟣', 'Remolacha', 'muy', 'remolacha'], ['cebolla', '🧅', 'Cebolla, chalota', 'muy', 'cebolla'], ['ajo', '🧄', 'Ajo', 'muy'],
    ['ajo_negro', '🧄', 'Ajo negro', 'gris', undefined, { obs: 'envejecido, sin dato claro' }],
    ['puerro', '🥬', 'Puerro, apio', 'muy', 'puerro'], ['hinojo', '🌿', 'Hinojo', 'muy', 'hinojo'], ['lechuga', '🥬', 'Lechuga', 'muy', 'hojas'],
    ['canonigos', '🥬', 'Canónigos, rúcula', 'muy', 'hojas'], ['endivia', '🥬', 'Endivia, escarola', 'muy', 'hojas'], ['berros', '🌿', 'Berros', 'muy', 'hojas'],
    ['brocoli', '🥦', 'Brócoli, bimi', 'muy', 'brocoli'], ['coliflor', '🥦', 'Coliflor', 'muy', 'coliflor'], ['col', '🥬', 'Col, lombarda, kale', 'muy', 'col'],
    ['coles_bruselas', '🥬', 'Coles de Bruselas', 'muy', 'coles_bruselas'], ['pak_choi', '🥬', 'Pak choi', 'muy', 'col_china'], ['alcachofa', '🌱', 'Alcachofa', 'muy', 'alcachofa'],
    ['esparragos', '🌱', 'Espárragos verdes', 'muy', 'esparragos'], ['judias_verdes', '🫛', 'Judías verdes', 'muy', 'judias_verdes'],
    ['pimiento', '🫑', 'Pimiento', 'baja', 'pimiento', { obs: 'dos opiniones' }], ['setas', '🍄', 'Setas', 'baja', 'setas', { obs: 'solo muy frescas' }],
  ]) },
  { id: 'legumbres', ico: '🫛', nombre: 'Legumbres', nota: 'Desechar el agua del remojo y hervir 10 min a 100 °C.', teclas: teclas([
    ['guisantes', '🫛', 'Guisantes', 'muy', 'legumbres', { med: 'remojo 24–72 h' }], ['lentejas_rojas', '🫘', 'Lentejas rojas', 'muy', 'legumbres', { med: 'remojo 24–72 h' }],
    ['azukis', '🫘', 'Azukis', 'muy', 'legumbres', { med: 'remojo 24–72 h' }],
    ['proteina_guisante', '🥤', 'Proteína de guisante', 'muy', undefined, { med: '1 cacito', obs: 'en polvo, sin aromas; misma clase que el guisante' }],
  ]) },
  { id: 'frutas', ico: '🍎', nombre: 'Frutas', nota: 'Nunca demasiado maduras.', teclas: teclas([
    ['manzana', '🍎', 'Manzana', 'muy', 'manzana'], ['pera', '🍐', 'Pera', 'muy', 'pera'], ['arandanos', '🫐', 'Arándanos', 'muy', 'frutos_rojos'], ['moras', '🫐', 'Moras', 'muy', 'frutos_rojos'],
    ['uva', '🍇', 'Uva', 'muy', 'uvas'], ['melon', '🍈', 'Melón', 'muy', 'melon'], ['mango', '🥭', 'Mango', 'muy', 'mango'], ['cerezas', '🍒', 'Cerezas', 'muy', 'frutos_rojos'],
    ['melocoton', '🍑', 'Melocotón, nectarina', 'muy', 'melocoton'], ['albaricoque', '🍑', 'Albaricoque', 'muy', 'melocoton'], ['granada', '🔴', 'Granada', 'muy', 'granada'],
    ['higos', '🟣', 'Higos frescos', 'muy', 'higos'], ['lichi', '⚪', 'Lichi', 'muy', 'ciruela'], ['grosellas', '🔴', 'Grosellas', 'muy', 'frutos_rojos'],
    ['coco', '🥥', 'Coco', 'muy', 'coco', { med: '¼ de taza' }], ['platano_verde', '🍌', 'Plátano verde', 'baja', 'platano', { obs: 'el maduro, aparte' }],
    ['ciruela', '🟣', 'Ciruela', 'baja', 'ciruela'], ['pitaya', '🩷', 'Pitaya', 'baja', 'fruta'],
  ]) },
  { id: 'frutos_secos', ico: '🌰', nombre: 'Frutos secos y semillas', teclas: teclas([
    ['frutos_secos', '🌰', 'Macadamia, pistachos, avellanas, almendras', 'baja', 'frutos_secos', { med: '10 unidades' }], ['castanas', '🌰', 'Castañas', 'baja', undefined, { med: '1 puñado' }],
    ['pinones', '🌰', 'Piñones, sésamo', 'baja', 'semillas', { med: '1 cucharada' }], ['pipas', '🌻', 'Pipas de calabaza o girasol', 'baja', 'semillas', { med: '2 cucharadas' }],
    ['chia', '🌱', 'Chía, lino', 'baja', 'semillas', { med: '2 cucharadas' }],
    // Desde la 0.68.0. La crema lleva la clase de sus frutos secos; el cáñamo no figura en las listas.
    ['crema_fs', '🌰', 'Crema de frutos secos, tahini', 'baja', 'crema_fs', { med: '1 cucharada', obs: 'de almendra, avellana, macadamia o sésamo' }],
    ['canamo', '🌱', 'Semillas de cáñamo', 'gris', undefined, { med: '1 cucharada', obs: 'no figura en las listas' }],
  ]) },
  { id: 'grasas', ico: '🫒', nombre: 'Grasas, hierbas y especias', teclas: teclas([
    ['aove', '🫒', 'AOVE', 'muy', 'aceite'], ['aceite_coco', '🥥', 'Aceite de coco', 'muy', 'aceite'], ['ghee', '🧈', 'Ghee', 'muy', 'mantequilla'],
    ['nata_coco', '🥥', 'Nata de coco', 'baja', undefined, { med: '3 cucharadas', obs: 'mira la etiqueta' }],
    ['perejil', '🌿', 'Perejil, cilantro, albahaca', 'muy'], ['tomillo', '🌿', 'Tomillo, romero, orégano', 'muy'], ['menta', '🌿', 'Menta, laurel', 'muy'],
    ['curcuma', '🫚', 'Cúrcuma, jengibre fresco', 'muy'], ['comino', '🌱', 'Comino', 'muy'], ['sal', '🧂', 'Sal', 'muy'],
    ['pimienta', '⚫', 'Pimienta negra', 'baja', undefined, { obs: 'por consultar' }], ['canela', '🟤', 'Canela', 'baja', undefined, { obs: 'por consultar' }],
  ]) },
  { id: 'bebidas', ico: '🍵', nombre: 'Bebidas y endulzantes', teclas: teclas([
    ['agua', '💧', 'Agua', 'muy'], ['infusiones', '🍵', 'Infusiones', 'muy', undefined, { obs: 'manzanilla, menta, rooibos' }], ['bebida_vegetal', '🥛', 'Bebida vegetal', 'muy', 'bebida_vegetal', { obs: 'sin endulzar' }],
    ['caldo_huesos', '🍲', 'Caldo de huesos', 'no', 'caldo', { obs: 'casero: máx. 2 h' }],
    ['miel', '🍯', 'Miel', 'muy', 'miel'], ['stevia', '🌱', 'Stevia', 'muy'], ['agua_gas', '🫧', 'Agua con gas', 'baja'], ['descafeinado', '☕', 'Café descafeinado', 'baja'], ['te_blanco', '🍵', 'Té blanco', 'baja'],
  ]) },
  { id: 'gris', ico: '🟠', nombre: 'Zona gris', nota: 'Las fuentes no se ponen de acuerdo: cuentan como ámbar.', teclas: teclas([
    ['papaya', '🟠', 'Papaya', 'gris', 'mango'], ['algarroba', '🟤', 'Algarroba', 'gris'], ['nueces', '🌰', 'Nueces y anacardos', 'gris', 'frutos_secos'],
    ['limon', '🍋', 'Limón', 'gris'], ['vinagre_manzana', '🍏', 'Vinagre de manzana', 'gris'], ['calamar', '🐙', 'Pulpo, sepia, calamar', 'gris', 'calamar'],
  ], false) },
  { id: 'altos', ico: '🔴', nombre: 'Altos en histamina', nota: 'Altos o liberadores. Si los has tomado, apúntalos igual: son los que más ayudan a ver el patrón.', teclas: teclas([
    ['conservas', '🥫', 'Latas y conservas', 'no', '?', { obs: 'pescado, verdura, legumbre, tomate' }], ['embutidos', '🥓', 'Embutidos', 'no', 'jamon', { obs: 'jamón, chorizo, salchichón, fuet, morcilla' }],
    ['carne_procesada', '🌭', 'Carne procesada', 'no', 'carne_picada', { obs: 'salchichas, adobados, picada envasada' }], ['carne_madurada', '🥩', 'Carne madurada', 'no', 'ternera', { obs: 'chuletón, vaca vieja, maduración larga' }], ['pescado_azul', '🐟', 'Pescado azul', 'no', 'sardinas', { obs: 'salmón, atún, sardina, caballa, anchoa' }],
    ['ahumados', '💨', 'Ahumados', 'no', 'salmon_ahumado', { obs: 'salmón ahumado, bacon' }], ['marisco', '🦐', 'Marisco', 'no', 'marisco', { obs: 'gambas, mejillones, cangrejo' }],
    ['queso_curado', '🧀', 'Quesos curados', 'no', 'queso', { obs: 'semicurado, tierno, rallado, azul' }], ['tomate', '🍅', 'Tomate', 'no', 'tomate', { obs: 'y salsas, ketchup, gazpacho' }],
    ['espinaca', '🥬', 'Espinaca y acelga', 'no', 'espinacas'], ['berenjena', '🍆', 'Berenjena', 'no', 'berenjena'], ['aguacate', '🥑', 'Aguacate', 'no', 'aguacate'],
    ['encurtidos', '🫒', 'Aceitunas y encurtidos', 'no', 'aceitunas', { obs: 'pepinillos, chucrut, kimchi' }], ['picantes', '🌶️', 'Picantes', 'no', undefined, { obs: 'chile, cayena, pimentón, curry' }],
    ['fresas', '🍓', 'Fresas y frambuesas', 'no', 'fresas'], ['citricos', '🍊', 'Cítricos', 'no', 'naranja', { obs: 'naranja, mandarina, pomelo' }], ['kiwi', '🥝', 'Kiwi', 'no', 'kiwi'],
    ['pina', '🍍', 'Piña', 'no', 'pina'], ['platano_maduro', '🍌', 'Plátano maduro', 'no', 'platano'], ['chocolate', '🍫', 'Chocolate y cacao', 'no', 'chocolate'],
    ['alcohol', '🍷', 'Alcohol', 'no', 'alcohol', { obs: 'vino, cerveza, cava' }], ['te_cafe', '🫖', 'Té negro y verde, café, kombucha', 'no'],
    ['vinagre', '🍶', 'Vinagre y salsas fermentadas', 'no', undefined, { obs: 'soja, mostaza, mayonesa' }], ['soja', '🫘', 'Soja y derivados', 'no', 'tofu', { obs: 'tofu, tempeh, bebida de soja' }],
    ['cubitos', '🧊', 'Cubitos de caldo', 'no'], ['levadura', '🍞', 'Levadura', 'no', 'pan', { obs: 'pan de levadura, levadura nutricional' }],
    ['sobras', '🥡', 'Sobras guardadas', 'no', undefined, { obs: 'de carne, pescado o queso' }], ['precocinados', '🍕', 'Precocinados', 'no', '?', { obs: 'y comida rápida' }],
    ['aditivos', '⚗️', 'Aditivos', 'no', undefined, { obs: 'glutamato, sulfitos, nitritos' }],
  ], false) },
]

export const TECLAS = new Map<string, Tecla>(PASILLOS.flatMap((p) => p.teclas).map((t) => [t.id, t]))
// Raciones que no están en alimentos.ts.
TECLAS.get('yema')!.propio = { p: 2.7, k: 55, u: '1 yema' }
TECLAS.get('castanas')!.propio = { p: 2, k: 190, u: '1 puñado' }
TECLAS.get('proteina_guisante')!.propio = { p: 24, k: 115, u: '1 cacito' }
TECLAS.get('cabrito')!.propio = { p: 26, k: 180, u: '1 ración' }
TECLAS.get('pato')!.propio = { p: 25, k: 260, u: '1 ración' }
TECLAS.get('potro')!.propio = { p: 28, k: 160, u: '1 filete' }
TECLAS.get('cochinillo')!.propio = { p: 25, k: 350, u: '1 ración' }
TECLAS.get('visceras')!.propio = { p: 26, k: 180, u: '1 ración' }
TECLAS.get('caza')!.propio = { p: 29, k: 160, u: '1 ración' }
// Comprobadas en tablas de composición (0.68.0): la cucharadita de ghee son unos 5 g.
TECLAS.get('ghee')!.propio = { p: 0, k: 45, u: '1 cucharadita' }
TECLAS.get('canamo')!.propio = { p: 3, k: 55, u: '1 cucharada' }
TECLAS.get('nata_coco')!.propio = { p: 1, k: 85, u: '3 cucharadas' }
for (const id of ['pipas', 'chia']) TECLAS.get(id)!.propio = { p: 4, k: 100, u: '2 cucharadas' }

/** Alimento tocado en una toma y cuántas raciones (sin cifra, una). */
export type AlimDia = { id: string; r?: number | null }
export const RACIONES: [number, string][] = [[0.5, '½'], [1, '1'], [1.5, '1½'], [2, '2'], [3, '3']]
export const racionTxt = (r?: number | null) => RACIONES.find(([n]) => n === (r ?? 1))?.[1] ?? String(r ?? 1)

/** La ración casera de una tecla, sin gramos («1 huevo», «2 lonchas»). `null` si no tiene. */
export const racionDe = (t: Tecla): string | null => {
  const u = t.propio?.u ?? t.al?.u
  return u ? u.replace(/\s*\([^)]*\)/g, '') : null
}
/** Proteína y kilocalorías estimadas de lo tocado. `sinEstimar`: lo que no se puede contar. */
export function aporte(alim: AlimDia[]): { prot: number; kcal: number; sinEstimar: string[] } {
  let prot = 0, kcal = 0
  const sinEstimar: string[] = []
  for (const a of alim) {
    const t = TECLAS.get(a.id), r = a.r ?? 1
    if (!t || t.sinEstimar) { sinEstimar.push(t?.nombre ?? a.id); continue }
    const u = t.al?.n ?? 1
    prot += (t.propio?.p ?? (t.al?.p ?? 0) * u) * r
    kcal += (t.propio?.k ?? (t.al?.k ?? 0) * u) * r
  }
  return { prot, kcal: Math.round(kcal), sinEstimar }
}

/** Luz de una tecla: verde no suma, ámbar suma 1 y roja suma 3. */
export type Luz = 'verde' | 'amarillo' | 'rojo'
export const LUZ: { [k in ClaseB]: Luz } = { muy: 'verde', baja: 'amarillo', gris: 'amarillo', no: 'rojo' }
export const PUNTOS: { [k in Luz]: number } = { verde: 0, amarillo: 1, rojo: 3 }
