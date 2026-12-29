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
  // 0.55.0 · iconos de dentro de las pantallas (sustituyen a los emojis)
  hora: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  crono: <><circle cx="12" cy="13.5" r="7.5" /><path d="M12 9.5v4l2.5 1.5M9.5 3h5M12 3v3" /></>,
  corazon: <path d="M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 0 0-7.1 7.1L12 21.5l8.8-8.8a5 5 0 0 0 0-7.1z" />,
  tension: <><path d="M4.5 17a8.5 8.5 0 1 1 15 0" /><path d="M12 13l3.5-4.5M3 20h18" /></>,
  glucosa: <><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" /><path d="M12 12v4M10 14h4" /></>,
  aire: <path d="M3 9h10a2.5 2.5 0 1 0-2.5-2.5M3 13h15a2.5 2.5 0 1 1-2.5 2.5M3 17h7a2 2 0 1 1-2 2" />,
  etiqueta: <><path d="M3 4h8l10 10-7 7L4 11z" transform="translate(0 -1)" /><path d="M7.5 7.5h.01" /></>,
  plato: <><path d="M6 3v7a2 2 0 0 0 4 0V3M8 3v18" /><path d="M17 21V3c-2 1.5-3 4-3 7 0 1.5 1 3 3 3" /></>,
  rayo: <path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12z" />,
  de_pie: <><circle cx="12" cy="4.5" r="2" /><path d="M12 7v8M8.5 10h7M12 15l-2.5 6.5M12 15l2.5 6.5" /></>,
  sentada: <><circle cx="9" cy="4.5" r="2" /><path d="M9 7v7h6v7M5 9.5v8.5h6M5 21v-3" /></>,
  tumbada: <><circle cx="6" cy="11" r="2" /><path d="M10 13h11v3M3 8v11M3 16h18v3" /></>,
  caminando: <><circle cx="13" cy="4.5" r="2" /><path d="M13 7l-1 7 3.5 3v4.5M12 14l-2 3.5-3 2M9.5 9.5L13 8l3 3.5 2.5.5" /></>,
  notar: <><path d="M4 5h16v11H9l-5 4z" /><path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01" /></>,
  nota: <><path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z" /><path d="M14.5 7.5l3 3" /></>,
  no: <><circle cx="12" cy="12" r="9" /><path d="M5.6 5.6l12.8 12.8" /></>,
  cama: <path d="M3 6v13M3 16h18v3M21 16v-3a3 3 0 0 0-3-3h-7v6M7 13h.01" />,
  luna: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />,
  bateria: <><rect x="3" y="8" width="16" height="9" rx="2" /><path d="M22 11v3M7 11v3M10.5 11v3" /></>,
  termometro: <><path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z" /><path d="M12 9v8" /></>,
  ola: <path d="M2 8c2.5-2.5 4.5-2.5 7 0s4.5 2.5 7 0 3.5-2 6-.5M2 14c2.5-2.5 4.5-2.5 7 0s4.5 2.5 7 0 3.5-2 6-.5" />,
  mano_bien: <><path d="M7 10v12" /><path d="M15 5.88L14 10h5.830a2 2 0 0 1 1.92 2.560l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.760a2 2 0 0 0 1.79-1.110L12 2a3.13 3.13 0 0 1 3 3.880z" /></>,
  mano_mal: <><path d="M17 14V2" /><path d="M9 18.120L10 14H4.170a2 2 0 0 1-1.92-2.560l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.760a2 2 0 0 0-1.79 1.110L12 22a3.13 3.13 0 0 1-3-3.880z" /></>,
  mano_regular: <g transform="rotate(90 12 12)"><path d="M7 10v12" /><path d="M15 5.88L14 10h5.830a2 2 0 0 1 1.92 2.560l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.760a2 2 0 0 0 1.79-1.110L12 2a3.13 3.13 0 0 1 3 3.880z" /></g>,
  jeringa: <path d="M18 2l4 4M20 4l-3 3M14.5 5.500l4 4L9 19H5v-4zM3 21l2-2M10 10l2 2M7.5 12.500l2 2" />,
  urgencias: <><rect x="3" y="3" width="18" height="18" rx="4" /><path d="M12 7.500v9M7.5 12h9" /></>,
  aviso: <><path d="M12 3.500L2.5 20h19z" /><path d="M12 10v4.500M12 17.300h.01" /></>,
  baja: <path d="M3 7l6 6 4-4 8 8M21 11.500V17h-5.5" />,
  sube: <path d="M3 17l6-6 4 4 8-8M21 12.500V7h-5.5" />,
  amanecer: <><path d="M5 18a7 7 0 0 1 14 0M2 18h20M12 3v5M9.5 5.500L12 3l2.5 2.500M4.2 10.200l1.5 1.500M19.8 10.200l-1.5 1.500M7 21.500h10" /></>,
  atardecer: <><path d="M5 18a7 7 0 0 1 14 0M2 18h20M12 3v5M9.5 5.500L12 8l2.5-2.500M4.2 10.200l1.5 1.500M19.8 10.200l-1.5 1.500M7 21.500h10" /></>,
  campana: <path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4" />,
  datos: <><ellipse cx="12" cy="6" rx="8" ry="3" /><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" /></>,
  ajustes: <><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></>,
  micro: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11.500a6.5 6.5 0 0 0 13 0M12 18v3" /></>,
  copo: <path d="M12 2.500v19M3.8 7.200l16.4 9.600M20.2 7.200L3.8 16.800M9.5 4l2.5 2 2.5-2M9.5 20l2.5-2 2.5 2" />,
  taza: <><path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10.500h1.500a2.5 2.5 0 0 1 0 5H17" /><path d="M8 3v3M12 3v3" /></>,
  reloj: <><rect x="7" y="7" width="10" height="10" rx="3" /><path d="M9 7l.7-4h4.600l.7 4M9 17l.7 4h4.600l.7-4M12 10v2.200l1.3.8" /></>,
  piel: <><path d="M12 3l9 4.5-9 4.5-9-4.500z" /><path d="M3 12l9 4.5 9-4.500M3 16.500L12 21l9-4.5" /></>,
  digestivo: <path d="M9 3v5.500a3 3 0 0 1-3 3 3 3 0 0 0-3 3c0 4 3.5 6.5 8 6.5 5.5 0 9-3.5 9-9V9.500a3 3 0 0 0-6 0V11" />,
  cerebro: <><path d="M12 5a3 3 0 0 0-5.5-1.500A3.5 3.5 0 0 0 4 9a3.5 3.5 0 0 0 .5 6.500A3.5 3.5 0 0 0 12 18z" /><path d="M12 5a3 3 0 0 1 5.5-1.500A3.5 3.5 0 0 1 20 9a3.5 3.5 0 0 1-.5 6.500A3.5 3.5 0 0 1 12 18z" /></>,
  biohacking: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />,
  // Iconos de los síntomas (casillas de Signos y síntomas)
  bien: <><circle cx="12" cy="12" r="9" /><path d="M8 12.5l2.8 2.8L16 9.5" /></>,
  cabeza: <><path d="M6 21v-3.5A7.5 7.5 0 1 1 18.5 12l1.5 2.5h-2V17a2 2 0 0 1-2 2h-2v2" /><path d="M12.5 6.5l-2 3h3l-2 3" /></>,
  espiral: <path d="M12 12a1.5 1.5 0 1 1 1.5 1.5A3.5 3.5 0 1 1 9 10a5.5 5.5 0 1 1 5.5 5.5A7.5 7.5 0 0 1 7 8" />,
  ojo: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="2.8" /></>,
  oido: <path d="M7 9a5 5 0 0 1 10 0c0 3-3 4-3 7a3 3 0 0 1-5.5 1.5M10 9.5a2 2 0 0 1 4 0c0 1-1 1.5-1.5 2.5M19.5 5a8 8 0 0 1 0 8" />,
  cara_triste: <><circle cx="12" cy="12" r="9" /><path d="M8.5 16s1.3-1.5 3.5-1.5 3.5 1.5 3.5 1.5M9 9.5h.01M15 9.5h.01" /></>,
  bateria_baja: <><rect x="3" y="8" width="16" height="9" rx="2" /><path d="M22 11v3M7 11v3" /></>,
  hueso: <path d="M8.5 15.5l7-7M6.2 13.8a2.4 2.4 0 1 0-2 4 2.4 2.4 0 1 0 4 2 2.4 2.4 0 0 0 .3-3.700zM17.8 10.200a2.4 2.4 0 1 0 2-4 2.4 2.4 0 1 0-4-2 2.4 2.4 0 0 0-.3 3.700z" />,
  llama: <path d="M12 21.5c-3.6 0-6.5-2.7-6.5-6.3 0-2.7 1.7-4.2 3-6 1-1.4 1.5-3 1.5-6.2 3.5 1.5 5 4.5 5 7 1-.5 1.5-1.5 1.7-2.5 1.3 1.7 1.8 3.7 1.8 5.7 0 3.6-2.9 8.3-6.5 8.300z" />,
  cabello: <path d="M6 3c-2 3.5 2 5.5 0 9s2 5.5 0 9M12 3c-2 3.5 2 5.5 0 9s2 5.5 0 9M18 3c-2 3.5 2 5.5 0 9s2 5.5 0 9" />,
  medias: <path d="M9 3h7v9.500l-4.5 4.300A3.7 3.7 0 0 1 6.2 11.700L9 9zM9 6.500h7" />,
  gotas: <path d="M8 4s3.5 4 3.5 6.500a3.5 3.5 0 0 1-7 0C4.5 8 8 4 8 4zM16.5 11s3 3.5 3 5.700a3 3 0 0 1-6 0c0-2.2 3-5.7 3-5.700z" />,
  // Síntomas del ciclo, de la secreción y de la digestión: un dibujo distinto por casilla
  colico: <><circle cx="12" cy="12" r="2" fill="currentColor" /><path d="M7.5 7.500a6.5 6.5 0 0 0 0 9M16.5 7.500a6.5 6.5 0 0 1 0 9M4.5 4.500a10.5 10.5 0 0 0 0 15M19.5 4.500a10.5 10.5 0 0 1 0 15" /></>,
  ovulo: <><ellipse cx="12" cy="12" rx="7" ry="9" /><circle cx="12" cy="13.5" r="2.5" fill="currentColor" /></>,
  senos: <><path d="M2.5 8c0 5.5 2 9 4.7 9S12 13.5 12 8c0 5.5 2 9 4.8 9s4.7-3.5 4.7-9" /><path d="M7.2 13.500h.01M16.8 13.500h.01" /></>,
  gota_poca: <><path d="M12 5s4 4.5 4 7.500a4 4 0 0 1-8 0C8 9.5 12 5 12 5z" fill="currentColor" /><path d="M8 20h.01M12 21h.01M16 20h.01" /></>,
  gota_llena: <path d="M12 2.500s7 7.5 7 12.500a7 7 0 0 1-14 0c0-5 7-12.5 7-12.500z" fill="currentColor" />,
  gota_hilo: <><path d="M12 2.500s5 5.5 5 9a5 5 0 0 1-10 0c0-3.5 5-9 5-9z" /><path d="M12 16.500v3.500M12 22h.01" /></>,
  gota_aviso: <><path d="M12 2.500s7 7.5 7 12.500a7 7 0 0 1-14 0c0-5 7-12.5 7-12.500z" /><path d="M12 10.500v4.500M12 18h.01" /></>,
  cara_nausea: <><circle cx="12" cy="12" r="9" /><path d="M8 15.500c1.3-1.5 2.7 1.5 4 0s2.7 1.5 4 0M8.5 9.500l1.5 1M15.5 9.500l-1.5 1" /></>,
  hinchazon: <><circle cx="12" cy="12" r="5" /><path d="M12 2v2.500M12 19.500V22M2 12h2.500M19.5 12H22M5 5l1.8 1.800M17.2 17.200L19 19M19 5l-1.8 1.800M6.8 17.200L5 19" /></>,
  burbujas: <><circle cx="8" cy="15" r="4.5" /><circle cx="16.5" cy="8.5" r="3" /><circle cx="17.5" cy="18.5" r="1.8" /><circle cx="8.5" cy="5.5" r="1.5" /></>,
  cerrar: <path d="M6 6l12 12M18 6L6 18" />,
}

/** `n`: clave del icono. Sin clave conocida no pinta nada (el texto de al lado sigue diciendo qué es). */
export function Icono({ n }: { n: string }) {
  const t = TRAZOS[n]
  return t ? <svg className="icono" viewBox="0 0 24 24" aria-hidden="true">{t}</svg> : null
}
/** El mismo icono al tamaño de la letra que lo acompaña, para títulos, botones y líneas de texto (0.55.0). */
export function Ico({ n, tono }: { n: string; tono?: string }) {
  const t = TRAZOS[n]
  return t ? <svg className={'icono il' + (tono ? ' tono-' + tono : '')} viewBox="0 0 24 24" aria-hidden="true">{t}</svg> : null
}
export const hayIcono = (n: string) => n in TRAZOS
