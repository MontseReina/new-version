/** Una sesión de Nurosym (estimulación del nervio vago en la oreja). */
export type SesionNurosym = {
  hora?: string | null
  min?: number | null
  /** Nivel que marca el aparato (sin unidades). */
  intensidad?: number | null
  /** Cómo se notó la descarga. */
  descarga?: Descarga | null
  sentido?: string[] | null
  /** Con qué puede tener que ver lo que sentí: no lo decide la app, lo marca ella. */
  causa?: string[] | null
  que?: string | null
  guardado?: boolean | null
}
export type NurosymDia = { sesiones?: SesionNurosym[] }
export type Descarga = 'no' | 'leve' | 'moderada' | 'alta'

export const DESCARGAS: { id: Descarga; t: string }[] = [
  { id: 'no', t: 'No la noté' }, { id: 'leve', t: 'Súper leve' }, { id: 'moderada', t: 'Moderada' }, { id: 'alta', t: 'Alta' },
]
export const SENTIDO: { id: string; t: string }[] = [
  { id: 'bien', t: 'Bien, sin molestias' }, { id: 'calma', t: 'Calma' }, { id: 'nauseas', t: 'Náuseas' }, { id: 'malestar', t: 'Malestar' },
  { id: 'mareo', t: 'Mareo' }, { id: 'cabeza', t: 'Dolor de cabeza' }, { id: 'cansancio', t: 'Cansancio' },
  { id: 'palpitaciones', t: 'Palpitaciones' }, { id: 'pecho', t: 'Dolor en el pecho' }, { id: 'oreja', t: 'Molestia en la oreja' },
]
export const CAUSAS: { id: string; t: string }[] = [
  { id: 'nurosym', t: 'Nurosym' }, { id: 'regla', t: 'La regla' }, { id: 'resfriado', t: 'Gripe o resfriado' }, { id: 'otra', t: 'Otra cosa' }, { id: 'nose', t: 'No lo sé' },
]
/** Lo que el manual del aparato pide para parar la sesión. */
export const PARAR = ['mareo', 'pecho']

const nombres = (ids: string[] | null | undefined, de: { id: string; t: string }[]) => de.filter((x) => ids?.includes(x.id)).map((x) => x.t)

/** La sesión en una línea: «5 min · intensidad 14 · descarga súper leve · Náuseas, Malestar». */
export function resumenSesion(s: SesionNurosym): string {
  const d = DESCARGAS.find((x) => x.id === s.descarga)
  const partes = [
    s.min != null ? `${s.min} min` : null,
    s.intensidad != null ? `intensidad ${s.intensidad}` : null,
    d ? (d.id === 'no' ? 'descarga sin notar' : `descarga ${d.t.toLowerCase()}`) : null,
    nombres(s.sentido, SENTIDO).join(', ') || null,
  ].filter(Boolean)
  const c = nombres(s.causa, CAUSAS)
  if (c.length) partes.push(`puede ser por: ${c.join(', ')}`)
  return partes.join(' · ') || 'Sin rellenar'
}
