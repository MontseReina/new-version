/**
 * Energía de cada toma (desde la 0.68.0): reparto orientativo de la cifra diaria entre las tomas y propuestas para
 * llegar a ella sin aumentar el volumen del plato. Las propuestas son teclas de la báscula, con su ración casera.
 * La cifra diaria la pone la usuaria en «Mis horarios y reglas»; aquí no hay ninguna.
 */
import { TECLAS, aporte, racionDe, type AlimDia, type Tecla } from './bascula'
import type { Estado, NutriCfg, TomaDef, TomaDia } from './logica'

/** Peso de cada toma en el reparto de la cifra diaria: las principales pesan el doble que las intermedias. */
const PESO: { [id: string]: number } = { desayuno: 4, media_manana: 2, comida: 4.5, snack: 3, cena: 4, batido: 2 }

/** Lo que le toca a una toma de la cifra diaria, redondeado a decenas. `null` si no hay cifra. */
export function metaDeToma(cfg: NutriCfg, defs: TomaDef[], id: string): number | null {
  if (!cfg.kcal_min) return null
  const total = defs.reduce((s, t) => s + (PESO[t.id] ?? 2), 0)
  return total ? Math.round((cfg.kcal_min * (PESO[id] ?? 2)) / total / 10) * 10 : null
}

/**
 * Teclas que suben la energía con poco volumen, en el orden en que se proponen. La lista y el orden salen de las
 * pautas y los libros de la propietaria (grasas para dar densidad al plato; ver la especificación en su proyecto):
 * aceites y ghee, aguacate, sésamo, frutos secos, semillas, aceitunas, queso fresco, yogur de coco, yema y coco.
 * No se proponen hidratos. Entran también teclas que el semáforo marca en gris o en rojo, por decisión de la
 * propietaria: el semáforo sigue contándolas igual.
 */
const DENSAS = ['aove', 'aceite_coco', 'ghee', 'aguacate', 'crema_fs', 'pinones', 'frutos_secos', 'nueces', 'pipas', 'chia', 'canamo', 'encurtidos', 'mozzarella', 'nata_coco', 'yogur_coco', 'yema', 'coco']

export interface Propuesta { tecla: Tecla; kcal: number; racion: string | null }

/** Lo que se puede añadir a la toma: lo que no está ya puesto ni se ha descartado. */
export function propuestas(alim: AlimDia[], descartadas: string[]): Propuesta[] {
  const fuera = new Set([...alim.map((a) => a.id), ...descartadas])
  return DENSAS.filter((id) => !fuera.has(id))
    .map((id) => TECLAS.get(id))
    .filter((t): t is Tecla => !!t)
    .map((t) => ({ tecla: t, kcal: aporte([{ id: t.id }]).kcal, racion: racionDe(t) }))
    .filter((p) => p.kcal > 0)
}

/** Cuánto se ha comido de lo apuntado con la báscula. Sin marcar, todo. */
export const CUANTO: [Estado, string, number][] = [['entera', 'Todo', 1], ['tres_cuartos', 'Tres cuartos', 0.75], ['media', 'La mitad', 0.5], ['tercio', 'Un tercio', 1 / 3]]
export const parteComida = (x?: TomaDia): number => CUANTO.find(([e]) => e === x?.estado)?.[2] ?? 1
