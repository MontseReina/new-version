import { modules } from './modules'
import { pilares } from './pilares'

/** Destinos de la barra, además de Inicio: Mi estado, Disautonomía, Signos y síntomas (0.52.0), SAMA, Nutrición e hidratación y Pilares.
 *  Todo lo demás se abre desde Pilares (y desde el pie de Inicio). */
export const BARRA: { id: string; to: string; name: string; corto?: string }[] = [
  { id: 'inicio', to: '/', name: 'Inicio' },
  { id: 'estado', to: '/estado', name: 'Mi estado' },
  { id: 'disautonomia', to: '/disautonomia', name: 'Disautonomía' },
  { id: 'signos', to: '/signos', name: 'Signos y síntomas', corto: 'Signos' },
  { id: 'sama', to: '/sama', name: 'SAMA' },
  { id: 'nutricion', to: '/nutricion', name: 'Nutrición e hidratación', corto: 'Nutrición' },
  { id: 'pilares', to: '/mas', name: 'Pilares' },
]
const EN_BARRA = BARRA.map((b) => b.id)

export type Seccion = { id: string; to: string; name: string; ico: string; preparacion?: boolean }
/** Lista de Pilares, en orden: Peso, las áreas que no están en la barra y, al final, Preguntas y Evaluaciones. */
export function seccionesDePilares(): Seccion[] {
  const pilar = (id: string): Seccion[] => pilares.filter((p) => p.id === id).map((p) => ({ id: p.id, to: '/' + p.path, name: p.name, ico: p.ico, preparacion: !p.Page && !p.enModulos }))
  const areas = modules.filter((m) => !m.oculto && !EN_BARRA.includes(m.id)).map((m) => ({ id: m.id, to: '/' + m.path, name: m.name, ico: m.ico }))
  const finales = ['preguntas', 'evaluaciones']
  const otros = pilares.filter((p) => !EN_BARRA.includes(p.id) && p.id !== 'peso' && !finales.includes(p.id)).flatMap((p) => pilar(p.id))
  return [...pilar('peso'), ...areas, ...otros, ...finales.flatMap(pilar)]
}
