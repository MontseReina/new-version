import type { ReactNode } from 'react'

/** Iconos de línea de la app (rediseño 0.51.0): mismo trazo en todos los móviles y siempre junto a su texto.
 *  Las claves de las áreas coinciden con el `id` de su módulo. */
const TRAZOS: { [k: string]: ReactNode } = {
  inicio: <path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  disautonomia: <><path d="M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 0 0-7.1 7.1L12 21.5l8.8-8.8a5 5 0 0 0 0-7.1z" /><path d="M6.5 12H9l1.5-2.5 3 5L15 12h2.5" /></>,
  sama: <><path d="M5 9h14l-1.6 11.5H6.6z" /><path d="M5 9c0-3.3 3-6 7-6s7 2.7 7 6" /></>,
  signos: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V3h6v1M9 13l2 2 4-4" /></>,
  sintomas: <><path d="M20 12a8 8 0 1 1-2.3-5.7" /><path d="M20 4v4h-4" /></>,
  oura: <><circle cx="12" cy="13" r="7.5" /><circle cx="12" cy="13" r="4.5" /><path d="M10 5.5l2-3 2 3" /></>,
  suplementos: <><path d="M10.5 20.5a5 5 0 0 1-7-7l9-9a5 5 0 0 1 7 7z" /><path d="M8 8l8 8" /></>,
  nutricion: <><path d="M3 11h18a9 9 0 0 1-18 0z" /><path d="M9 4v3M13 3v4M17 4v3" /></>,
  hidratacion: <path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" />,
  ejercicio: <path d="M3 12h4l3-8 4 16 3-8h4" />,
  emocional: <><circle cx="12" cy="12" r="9" /><path d="M8.5 14.5s1.3 1.5 3.5 1.5 3.5-1.5 3.5-1.5M9 9.5h.01M15 9.5h.01" /></>,
  pilares: <><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></>,
  estado: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3" /></>,
  peso: <><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M8.5 9a4 4 0 0 1 7 0M12 9l1.5-2" /></>,
  preguntas: <path d="M4 5h16v11H9l-5 4z" />,
  evaluaciones: <path d="M4 20V10M10 20V4M16 20v-7M21 20H3" />,
  todo: <><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><rect x="14" y="14" width="6" height="6" rx="1" /></>,
  pendientes: <path d="M4 7l1.5 1.5L8 6M4 16l1.5 1.5L8 15M11 7h9M11 16h9" />,
  calendario: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M8 3v4M16 3v4M4 10h16" /></>,
  anterior: <path d="M15 6l-6 6 6 6" />,
  siguiente: <path d="M9 6l6 6-6 6" />,
  cerrar: <path d="M6 6l12 12M18 6L6 18" />,
}

/** `n`: clave del icono. Sin clave conocida no pinta nada (el texto de al lado sigue diciendo qué es). */
export function Icono({ n }: { n: string }) {
  const t = TRAZOS[n]
  return t ? <svg className="icono" viewBox="0 0 24 24" aria-hidden="true">{t}</svg> : null
}
export const hayIcono = (n: string) => n in TRAZOS
