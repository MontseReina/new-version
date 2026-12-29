/** Lectura corta de cada medida de la pesada (0.54.0), como las explicaciones de Oura Ring: puntos breves con
 *  color. Verde = dentro de la referencia o yendo hacia ella; rojo = fuera de la referencia o alejándose;
 *  sin color = cambio que no acerca ni aleja. Describe; no pone metas ni cifras propias.
 *  Referencias: IMC, cortes de la OMS para personas adultas; grasa corporal, músculo esquelético y grasa
 *  visceral, tablas del manual de la báscula OMRON BF511 (las de grasa y músculo son para mujeres y cambian
 *  con la franja de edad, que se guarda en los ajustes `peso.franja`, nunca en el código). */
export type Franja = 'a' | 'b' | 'c'
export const FRANJAS: { id: Franja; nombre: string }[] = [
  { id: 'a', nombre: 'Hasta 39 años' },
  { id: 'b', nombre: 'De 40 a 59' },
  { id: 'c', nombre: '60 o más' },
]
export interface Punto { fecha: string; v: number }
export type Tono = 'verde' | 'rojo' | 'neutro'
/** Un punto de la lectura: su color, su símbolo (para no depender solo del color) y el texto. */
export interface Nota { tono: Tono; ico: string; texto: string }
/** Dónde cae la última cifra respecto a su referencia: por debajo, dentro o por encima. */
type Zona = -1 | 0 | 1

const n1 = (v: number, d = 1) => v.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d })
/** [normal desde, alto desde, muy alto desde] */
const GRASA: Record<Franja, [number, number, number]> = { a: [21, 33, 39], b: [23, 34, 40], c: [24, 36, 42] }
const MUSCULO: Record<Franja, [number, number, number]> = { a: [24.3, 30.4, 35.4], b: [24.1, 30.2, 35.2], c: [23.9, 30, 35] }
const tramo = (v: number, [n, a, m]: [number, number, number]) => (v < n ? 'bajo' : v < a ? 'normal' : v < m ? 'alto' : 'muy alto')
const edad = (f: Franja) => FRANJAS.find((x) => x.id === f)!.nombre.toLowerCase().replace(/^de /, '')
const zonaImc = (v: number): Zona => (v < 18.5 ? -1 : v < 25 ? 0 : 1)

/** Color de un cambio: en una medida que está por debajo de su referencia, subir es verde y bajar rojo; por
 *  encima, al revés; dentro de la referencia, el cambio no lleva color. `masEsMejor` (músculo): subir siempre verde. */
function tonoCambio(dif: number, zona: Zona | null, masEsMejor = false): Tono {
  if (masEsMejor) return dif > 0 ? 'verde' : 'rojo'
  if (!zona) return 'neutro'
  return (dif > 0) === (zona < 0) ? 'verde' : 'rojo'
}

/** Cambio frente a la pesada anterior y, con tres o más, frente a la primera. */
function cambios(p: Punto[], unidad: string, d: number, zona: Zona | null, masEsMejor = false): Nota[] {
  if (p.length < 2) return [{ tono: 'neutro', ico: '•', texto: 'Primera medida: la evolución se verá con la siguiente.' }]
  const ult = p[p.length - 1]
  const una = (ref: Punto, nombre: string): Nota => {
    const dif = ult.v - ref.v
    if (Math.abs(dif) < 0.5 / 10 ** d) return { tono: 'neutro', ico: '=', texto: `Igual que ${nombre} (${ref.fecha})` }
    return { tono: tonoCambio(dif, zona, masEsMejor), ico: dif > 0 ? '▲' : '▼', texto: `${dif > 0 ? 'Sube' : 'Baja'} ${n1(Math.abs(dif), d)}${unidad} desde ${nombre} (${ref.fecha})` }
  }
  const r = [una(p[p.length - 2], 'la anterior')]
  if (p.length > 2) r.push(una(p[0], 'la primera'))
  return r
}
const ref = (dentro: boolean, texto: string): Nota => ({ tono: dentro ? 'verde' : 'rojo', ico: dentro ? '✓' : '!', texto })

/** Puntos para debajo del gráfico de una medida. `imc` es el de la última pesada, si lo tiene: da el color
 *  a los cambios de peso. Vacío si no hay datos. */
export function lecturaDe(k: string, p: Punto[], franja: Franja | null, imc: number | null = null): Nota[] {
  if (!p.length) return []
  const v = p[p.length - 1].v
  switch (k) {
    case 'kg':
      return cambios(p, ' kg', 1, imc == null ? null : zonaImc(imc))
    case 'imc': {
      const z = zonaImc(v)
      const t = v < 18.5 ? 'bajo peso (OMS: menos de 18,5)' : v < 25 ? 'peso normal (OMS: 18,5 a 24,9)' : v < 30 ? 'sobrepeso (OMS: 25 a 29,9)' : 'obesidad (OMS: 30 o más)'
      return [ref(z === 0, `${n1(v)} · ${t}`), ...cambios(p, '', 1, z)]
    }
    case 'grasa_pct': {
      if (!franja) return [...cambios(p, ' puntos', 1, null), { tono: 'neutro', ico: '•', texto: 'Elige arriba tu franja de edad para compararlo con la referencia.' }]
      const [n, a] = GRASA[franja]
      const z: Zona = v < n ? -1 : v < a ? 0 : 1
      return [ref(z === 0, `${n1(v)} % · ${tramo(v, GRASA[franja])} (Omron, mujeres de ${edad(franja)}: ${n1(n)} a ${n1(a - 0.1)} %)`), ...cambios(p, ' puntos', 1, z)]
    }
    case 'musculo_pct': {
      const hid: Nota = { tono: 'neutro', ico: '•', texto: 'Varía con la hidratación.' }
      if (!franja) return [...cambios(p, ' puntos', 1, null, true), hid, { tono: 'neutro', ico: '•', texto: 'Elige arriba tu franja de edad para compararlo con la referencia.' }]
      const [n, a] = MUSCULO[franja]
      // En músculo, «alto» y «muy alto» son buenos: solo «bajo» va en rojo.
      return [ref(v >= n, `${n1(v)} % · ${tramo(v, MUSCULO[franja])} (Omron, mujeres de ${edad(franja)}: normal ${n1(n)} a ${n1(a - 0.1)} %)`), ...cambios(p, ' puntos', 1, null, true), hid]
    }
    case 'visceral': {
      const t = v <= 9 ? 'normal (Omron: 1 a 9)' : v <= 14 ? 'alto (Omron: 10 a 14)' : 'muy alto (Omron: 15 a 30)'
      return [ref(v <= 9, `Nivel ${n1(v, 0)} · ${t}`), ...cambios(p, v === 1 ? ' nivel' : ' niveles', 0, v <= 9 ? 0 : 1)]
    }
    default:
      return cambios(p, '', 1, null)
  }
}
