/** Lectura corta de cada medida de la pesada (0.54.0), como las explicaciones de Oura Ring: qué dice la
 *  última cifra frente a su referencia y cómo va respecto a las pesadas anteriores. Describe; no pone metas.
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

const n1 = (v: number, d = 1) => v.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d })
/** [normal desde, alto desde, muy alto desde] */
const GRASA: Record<Franja, [number, number, number]> = { a: [21, 33, 39], b: [23, 34, 40], c: [24, 36, 42] }
const MUSCULO: Record<Franja, [number, number, number]> = { a: [24.3, 30.4, 35.4], b: [24.1, 30.2, 35.2], c: [23.9, 30, 35] }
const tramo = (v: number, [n, a, m]: [number, number, number]) => (v < n ? 'bajo' : v < a ? 'normal' : v < m ? 'alto' : 'muy alto')
const edad = (f: Franja) => FRANJAS.find((x) => x.id === f)!.nombre.toLowerCase()

/** Cómo va la medida: frente a la pesada anterior y, con tres o más, frente a la primera. */
function evolucion(p: Punto[], unidad: string, d: number): string {
  if (p.length < 2) return 'Primera medida: la evolución se verá con la siguiente.'
  const ult = p[p.length - 1], ant = p[p.length - 2], pri = p[0]
  const igual = (dif: number) => Math.abs(dif) < 0.5 / 10 ** d
  const verbo = (dif: number) => (igual(dif) ? 'igual que' : dif > 0 ? 'sube' : 'baja')
  const cuanto = (dif: number) => (igual(dif) ? '' : ` ${n1(Math.abs(dif), d)}${unidad} desde`)
  const d1 = ult.v - ant.v, d2 = ult.v - pri.v
  const v1 = verbo(d1), v2 = verbo(d2)
  let s = `${v1[0].toUpperCase()}${v1.slice(1)}${cuanto(d1)} la anterior (${ant.fecha})`
  // Con el mismo verbo no se repite: «Sube 0,3 kg desde la anterior y 0,7 kg desde la primera».
  if (p.length > 2) s += v1 === v2 ? ` y${igual(d2) ? ' que' : cuanto(d2)} la primera (${pri.fecha})` : ` ${igual(d2) ? 'e' : 'y'} ${v2}${cuanto(d2)} la primera (${pri.fecha})`
  return s + '.'
}

/** Texto de una o dos líneas para debajo del gráfico de una medida. `null` si no hay datos. */
export function lecturaDe(k: string, p: Punto[], franja: Franja | null): string | null {
  if (!p.length) return null
  const v = p[p.length - 1].v
  switch (k) {
    case 'kg':
      return evolucion(p, ' kg', 1)
    case 'imc': {
      const t = v < 18.5 ? 'bajo peso según la OMS (menos de 18,5)' : v < 25 ? 'peso normal según la OMS (18,5 a 24,9)' : v < 30 ? 'sobrepeso según la OMS (25 a 29,9)' : 'obesidad según la OMS (30 o más)'
      return `${n1(v)}: ${t}. ${evolucion(p, '', 1)}`
    }
    case 'grasa_pct':
    case 'musculo_pct': {
      const tabla = k === 'grasa_pct' ? GRASA : MUSCULO
      const ev = evolucion(p, ' puntos', 1)
      const cola = k === 'musculo_pct' ? ' Varía con la hidratación.' : ''
      if (!franja) return `${ev}${cola} Elige arriba tu franja de edad para compararlo con la referencia de la báscula.`
      const [n, a] = tabla[franja]
      return `${n1(v)} %: ${tramo(v, tabla[franja])} según Omron (${n1(n)} a ${n1(a - 0.1)} % en mujeres de ${edad(franja).replace(/^de /, '')}). ${ev}${cola}`
    }
    case 'visceral': {
      const t = v <= 9 ? 'normal (1 a 9)' : v <= 14 ? 'alto (10 a 14)' : 'muy alto (15 a 30)'
      return `Nivel ${n1(v, 0)}: ${t} según Omron. ${evolucion(p, ' niveles', 0)}`
    }
    default:
      return evolucion(p, '', 1)
  }
}
