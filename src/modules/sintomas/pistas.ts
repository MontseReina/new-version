/** Botones de cada episodio (desde la 0.50.0): qué había pasado antes y hacia dónde apunta. Los lee también SAMA › Patrón. */
type Op = { id: string; t: string }
export const PREVIOS: Op[] = [
  { id: 'comida', t: 'Comida copiosa' }, { id: 'calor', t: 'Calor' }, { id: 'de_pie', t: 'De pie sin moverme' }, { id: 'esfuerzo', t: 'Esfuerzo' },
  { id: 'olor', t: 'Perfume u olor' }, { id: 'disgusto', t: 'Disgusto' }, { id: 'noche_corta', t: 'Noche corta' }, { id: 'infeccion', t: 'Infección' },
  { id: 'farmaco', t: 'Fármaco o contraste' }, { id: 'nada', t: 'Nada claro' },
]
export const PISTAS_REFLEJO: Op[] = [
  { id: 'mejor_tumbada', t: 'Mejoré tumbada' }, { id: 'una_hora', t: 'Duró una hora o menos' }, { id: 'al_levantarme', t: 'Empezó al ponerme de pie' }, { id: 'bostezos', t: 'Bostezos al final' },
]
export const PISTAS_MASTOCITO: Op[] = [
  { id: 'no_mejor_tumbada', t: 'No mejoré tumbada' }, { id: 'varias_horas', t: 'Duró varias horas' }, { id: 'cara_roja', t: 'Cara roja' }, { id: 'nariz', t: 'Nariz tapada' },
  { id: 'ronchas', t: 'Ronchas o picor' }, { id: 'resaca', t: 'Resaca de 1 a 3 días' },
]
/** Parejas que no pueden ser verdad a la vez. */
const OPUESTAS: [string, string][] = [['mejor_tumbada', 'no_mejor_tumbada'], ['una_hora', 'varias_horas']]
type ConPistas = { pistas?: string[] | null; duracion?: { n?: number | null; u?: 'seg' | 'min' | 'h' | null } | null }

/** La duración ya anotada marca sola su pista: hasta una hora, reflejo; dos o más, mastocito. */
export function pistaDuracion(x: ConPistas): string | null {
  const t = x.duracion
  if (t?.n == null) return null
  const min = t.u === 'h' ? t.n * 60 : t.u === 'seg' ? t.n / 60 : t.n
  return min <= 60 ? 'una_hora' : min >= 120 ? 'varias_horas' : null
}
/** Pistas de un episodio: las marcadas y la de la duración. Con duración anotada, esa pista solo sale de ella. */
export function pistasDe(x: ConPistas): string[] {
  const marcadas = x.pistas ?? []
  if (x.duracion?.n == null) return marcadas
  const d = pistaDuracion(x)
  return [...marcadas.filter((p) => p !== 'una_hora' && p !== 'varias_horas'), ...(d ? [d] : [])]
}
export function alternarPista(marcadas: string[], id: string): string[] {
  if (marcadas.includes(id)) return marcadas.filter((x) => x !== id)
  const par = OPUESTAS.find((p) => p.includes(id))
  return [...marcadas.filter((x) => !par?.includes(x)), id]
}
/** «Nada claro» quita lo demás, y al revés. */
export const alternarPrevio = (marcados: string[], id: string) =>
  marcados.includes(id) ? marcados.filter((x) => x !== id) : id === 'nada' ? ['nada'] : [...marcados.filter((x) => x !== 'nada'), id]
const cuenta = (ps: string[], de: Op[]) => de.filter((o) => ps.includes(o.id)).length
export function resumenPistas(ps: string[]): string {
  const r = cuenta(ps, PISTAS_REFLEJO), m = cuenta(ps, PISTAS_MASTOCITO)
  if (r && m) return `Hay pistas de los dos: ${r} de reflejo y ${m} de mastocito. Pueden ir juntos.`
  if (r) return `Solo pistas de reflejo vasovagal: ${r}.`
  if (m) return `Solo pistas de mastocito: ${m}.`
  return 'Sin pistas marcadas todavía.'
}
export const nombresDe = (ids: string[], de: Op[]) => de.filter((o) => ids.includes(o.id)).map((o) => o.t.toLowerCase()).join(', ')
