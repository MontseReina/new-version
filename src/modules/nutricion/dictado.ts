/** De lo que se dice o se escribe («pavo, trigo sarraceno, olivas y dos huevos») a las teclas de la báscula. */
import { PASILLOS, RACIONES, TECLAS, racionDe, type AlimDia, type Tecla } from './bascula'
import { normH } from './histamina'

/** Otras formas de decir cada tecla (en singular; el plural se admite solo). Su propio nombre ya vale. */
const FORMAS: { [id: string]: string } = {
  pollo: 'pechuga de pollo|muslo de pollo|contramuslo|pechuga', pavo: 'pechuga de pavo|filete de pavo', ternera: 'filete de ternera|carne de ternera',
  proteina_guisante: 'proteina de guisante|proteina guisante|proteina vegetal de guisante',
  cerdo: 'cerdo|lomo de cerdo|solomillo de cerdo|costilla de cerdo|secreto iberico|presa iberica|chuleta de cerdo|cinta de lomo|codillo|panceta|panceta fresca|magro de cerdo|aguja de cerdo|manita de cerdo|oreja de cerdo|careta|pluma iberica|lagarto iberico|costilla iberica', cochinillo: 'lechon|tostón', cabrito: 'chivo|choto', pato: 'magret|magret de pato|confit de pato', codorniz: 'codorniz', potro: 'caballo|carne de caballo',
  visceras: 'viscera|higado|higadito|rinon|molleja|casqueria', caza: 'ciervo|venado|jabali|perdiz|corzo|carne de caza', carne_madurada: 'chuleton|carne madurada|vaca madurada|vaca vieja',
  merluza: 'pescadilla', bacalao: 'bacalao', huevo: 'huevo|clara|tortilla francesa|tortilla|revuelto', yema: 'yema de huevo',
  queso_fresco: 'queso fresco|queso fresco de cabra|queso fresco de oveja', queso_coco: 'queso vegano de coco', requeson: 'requeson|cottage|queso cottage|ricotta', mozzarella: 'mozzarella|burrata', yogur: 'yogur|yogur de cabra|yogur de oveja|yogurt|skyr', yogur_coco: 'yogur de coco|yogurt de coco|yogur vegano de coco',
  arroz: 'arroz|arroz blanco|arroz basmati|basmati|crema de arroz|tortita de arroz', sarraceno: 'sarraceno|alforfon|pan de trigo sarraceno|pan de sarraceno|tostada de trigo sarraceno|tostada de sarraceno', quinoa: 'quinua', avena: 'avena|copos de avena|porridge', maiz: 'maiz|mazorca|tortita de maiz', teff: 'teff|sorgo',
  boniato: 'batata|moniato', yuca: 'mandioca|tapioca', patata: 'patata|papa|patata morada', calabacin: 'espagueti de calabacin', nabo: 'nabo|rabano|rabanito', remolacha: 'betarraga', cebolla: 'cebolla|chalota|cebolleta',
  puerro: 'puerro|apio', canonigos: 'canonigo|rucula', endivia: 'endivia|escarola', berros: 'berro', brocoli: 'brocoli|bimi|brecol', col: 'col|lombarda|kale|repollo|col rizada', coles_bruselas: 'col de bruselas|coles de bruselas', pak_choi: 'pak choi|pack choi|bok choy|col china', esparragos: 'esparrago|esparrago verde', judias_verdes: 'judia verde|vaina',
  setas: 'seta|champinon|shiitake|boletus', pimiento: 'pimiento rojo|pimiento verde', lentejas_rojas: 'lenteja roja|lenteja', azukis: 'azuki',
  arandanos: 'arandano', moras: 'mora', melocoton: 'melocoton|nectarina|paraguayo', higos: 'higo|higo fresco|breva', lichi: 'lichi|litchi|lychee', grosellas: 'grosella', coco: 'coco|coco rallado', platano_verde: 'platano verde|banana verde', platano_maduro: 'platano maduro', pitaya: 'pitahaya|fruta del dragon', melon: 'melon|sandia',
  frutos_secos: 'fruto seco|macadamia|nuez de macadamia|pistacho|avellana|almendra', crema_fs: 'crema de avellana|crema de almendra|crema de macadamia|crema de frutos secos|crema de pistacho|tahini|tahina|crema de sesamo', canamo: 'canamo|semilla de canamo', nata_coco: 'nata de coco|crema de coco', pinones: 'pinon|sesamo', pipas: 'pipa|pipa de calabaza|pipa de girasol|semilla de calabaza|semilla de girasol', chia: 'chia|lino|semilla de lino|semilla de chia|linaza',
  aove: 'aove|aceite|aceite de oliva|aceite de oliva virgen extra', ghee: 'ghee|mantequilla clarificada', perejil: 'perejil|cilantro|albahaca', tomillo: 'tomillo|romero|oregano', menta: 'laurel|hierbabuena', curcuma: 'curcuma|jengibre|jengibre fresco', pimienta: 'pimienta',
  infusiones: 'infusion|manzanilla|rooibos|tila|poleo|infusion de menta', bebida_vegetal: 'leche de coco|leche de almendra|leche de avena|leche de arroz|bebida de coco|bebida de almendra|bebida de avena|bebida de arroz', descafeinado: 'descafeinado|cafe descafeinado',
  nueces: 'nuez|nueces|anacardo', calamar: 'pulpo|sepia|calamar|chipiron',
  conservas: 'lata|conserva|atun en lata|lata de atun|atun de lata', embutidos: 'embutido|jamon|jamon serrano|jamon iberico|jamon york|chorizo|salchichon|fuet|lomo embuchado|morcilla|butifarra|sobrasada|longaniza|lacon|torrezno|panceta curada|cecina|mortadela|chopped', carne_procesada: 'salchicha|fiambre|fiambre de pavo|pavo en lonchas|carne picada|hamburguesa', pescado_azul: 'atun|salmon|sardina|caballa|anchoa|boqueron|bonito',
  ahumados: 'ahumado|salmon ahumado|bacon|beicon', marisco: 'gamba|langostino|mejillon|cangrejo|almeja', queso_curado: 'queso semicurado|queso rallado|queso azul|parmesano|manchego', tomate: 'tomate|tomate cherry|salsa de tomate|tomate frito|ketchup|gazpacho', espinaca: 'espinaca|acelga',
  encurtidos: 'aceituna|oliva|encurtido|pepinillo|chucrut|kimchi|alcaparra', picantes: 'picante|chile|cayena|pimenton|curry|guindilla', fresas: 'fresa|freson|frambuesa|fruto rojo', citricos: 'citrico|naranja|mandarina|pomelo', chocolate: 'chocolate|cacao|nibs de cacao', alcohol: 'vino|cerveza|cava|copa de vino', te_cafe: 'cafe|te verde|te negro|kombucha|te matcha|matcha',
  vinagre: 'vinagre|salsa de soja|mostaza|mayonesa|tamari', soja: 'soja|tofu|tempeh|bebida de soja|leche de soja', caldo_huesos: 'caldo de hueso', cubitos: 'cubito|cubito de caldo|pastilla de caldo', levadura: 'levadura|pan de levadura|levadura nutricional', sobras: 'sobra', precocinados: 'precocinado|comida rapida|pizza',
  vinagre_manzana: 'vinagre de manzana', limon: 'limon|zumo de limon|lima', castanas: 'castana|harina de castana', miel: 'miel',
}
/** Palabras que valen para varias teclas: se pregunta cuál. */
const DUDAS: { [palabra: string]: string[] } = {
  platano: ['platano_verde', 'platano_maduro', 'platano_macho'], banana: ['platano_verde', 'platano_maduro'],
  queso: ['queso_fresco', 'queso_coco', 'mozzarella', 'queso_curado'], 'queso de cabra': ['queso_fresco', 'queso_curado'], 'queso de oveja': ['queso_fresco', 'queso_curado'],
  caldo: ['caldo_huesos', 'cubitos'], te: ['te_blanco', 'te_cafe'],
}
/** Cosas que no están en la báscula y que se leerían mal por trozos («yogur de coco» no es yogur y coco): se quedan sin reconocer. */
const SIN_TECLA = ['caldo de pollo', 'caldo de verdura', 'caldo de pescado', 'yogur de soja', 'agua de coco', 'harina de coco', 'harina de almendra', 'azucar de coco', 'helado de coco', 'tortilla de patata', 'pan de ajo', 'batido de proteina', 'batido']
const NUMEROS: { [k: string]: number } = { medio: 0.5, media: 0.5, un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 }
const UNIDAD = 'racion(?:es)?|plato|taza|vaso|cucharadas?|cucharaditas?|lonchas?|rodajas?|trozos?|trocitos?|filetes?|punado|unidades|piezas?|rebanadas?|chorro|chorrito|poco|pizca'
/** Palabras que no son alimentos. */
const RELLENO = new Set(('y e o a al de del la el los las lo con sin en para por un una uno unos unas he hemos comido tomado desayunado cenado merendado desayuno comida cena merienda media manana tarde hoy tambien mas muy algo '
  + 'plancha horno vapor hervido hervida cocido cocida asado asada crudo cruda salteado salteada rallado rallada fresco fresca picado trozo trocito pan tostada pure crema harina bueno pues vale eh ensalada apunta ponme anade me').split(' '))

const plural = (w: string) => (w.endsWith('z') ? w.slice(0, -1) + '(?:z|ces)' : w.endsWith('s') ? w : w + '(?:s|es)?')
const patron = (f: string) => normH(f).split(' ').map(plural).join(' ')
const VISTAS = new Set<string>()
const FRASES = [
  ...PASILLOS.flatMap((p) => p.teclas).flatMap((t) => [normH(t.nombre), ...(FORMAS[t.id] ?? '').split('|').map(normH)].filter(Boolean).map((f) => ({ f, ids: [t.id] }))),
  ...Object.entries(DUDAS).map(([f, ids]) => ({ f, ids })),
  ...SIN_TECLA.map((f) => ({ f, ids: [] as string[] })),
].filter(({ f }) => !VISTAS.has(f) && !!VISTAS.add(f))
  .sort((a, b) => b.f.split(' ').length - a.f.split(' ').length || b.f.length - a.f.length)
  .map((x) => ({ ...x, re: new RegExp(`(?:(?<= )(${Object.keys(NUMEROS).join('|')}|\\d+) )?(?:(${UNIDAD}) (?:de )?)?(?<= )${patron(x.f)}(?= )`, 'g') }))

/** Raciones que son un número de piezas: solo si la ración se cuenta en piezas («1 huevo», «2 higos»), no en platos ni cucharadas. */
function raciones(t: Tecla, n: number): number | undefined {
  const m = /^(\d+) (\S+)/.exec(normH(racionDe(t) ?? ''))
  if (!m) return undefined
  const pieza = m[2].replace(/(?:es|s)$/, '')
  const propia = /^(?:pieza|median[oa]?|racion)$/.test(pieza) || [t.nombre, ...(FORMAS[t.id] ?? '').split('|')].some((f) => normH(f).split(' ')[0].replace(/(?:es|s)$/, '') === pieza)
  const r = n / Number(m[1])
  return propia && r !== 1 && RACIONES.some(([x]) => x === r) ? r : undefined
}

export interface Leido { alim: AlimDia[]; dudas: { texto: string; ids: string[] }[]; resto: string[] }
/** Lee lo dicho. Cada trozo cuenta una vez y gana la forma más larga («ajo negro» antes que «ajo»). */
export function leerDictado(texto: string): Leido {
  // Comas y puntos separan; el resto de signos desaparecen.
  let t = ' ' + texto.split(/[,.;\n]+/).map(normH).filter(Boolean).join(' | ') + ' '
  const hallados: { pos: number; ids: string[]; texto: string; n?: number; unidad: boolean }[] = []
  for (const x of FRASES) {
    t = t.replace(x.re, (todo: string, num: string | undefined, uni: string | undefined, pos: number) => {
      hallados.push({ pos, ids: x.ids, texto: x.f, n: num ? NUMEROS[num] ?? Number(num) : undefined, unidad: !!uni })
      return '#'.repeat(todo.length)
    })
  }
  hallados.sort((a, b) => a.pos - b.pos)
  const alim: AlimDia[] = [], dudas: Leido['dudas'] = []
  const fuera = hallados.filter((h) => !h.ids.length).map((h) => h.texto)
  for (const h of hallados) {
    if (!h.ids.length) continue
    if (h.ids.length > 1) { if (!dudas.some((d) => d.texto === h.texto)) dudas.push({ texto: h.texto, ids: h.ids }); continue }
    if (alim.some((a) => a.id === h.ids[0])) continue
    const r = h.n != null && !h.unidad ? raciones(TECLAS.get(h.ids[0])!, h.n) : undefined
    alim.push(r ? { id: h.ids[0], r } : { id: h.ids[0] })
  }
  // Lo que queda sin reconocer, en trozos, sin palabras de relleno en los extremos.
  const resto = [...fuera, ...t.split(/[#|]+/).map((s) => {
    const w = s.trim().split(' ').filter(Boolean)
    const sobra = (p: string) => RELLENO.has(p) || p in NUMEROS || /^\d+$/.test(p) || new RegExp(`^(?:${UNIDAD})$`).test(p)
    while (w.length && sobra(w[0])) w.shift()
    while (w.length && sobra(w[w.length - 1])) w.pop()
    return w.join(' ')
  }).filter(Boolean)]
  return { alim, dudas, resto }
}

/** ¿Responde la tecla a lo buscado? Por su nombre o por otra forma de decirlo. */
export const coincide = (t: Tecla, busca: string) => {
  const suelto = busca.length > 4 ? busca.replace(/s$/, '') : busca
  return [t.nombre, ...(FORMAS[t.id] ?? '').split('|')].some((f) => f && (' ' + normH(f)).includes(' ' + suelto))
}
/** Cómo se escribe cada duda al preguntarla. */
export const nombreDuda = (d: string) => ({ platano: 'plátano', te: 'té' } as { [k: string]: string })[d] ?? d
