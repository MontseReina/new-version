/**
 * Pilares: apartados que no se rellenan a diario. Aparecen al pie de Inicio y en la pestaña «Pilares».
 * Un pilar sin `Page` se muestra como «en preparación».
 */
import type { ComponentType } from 'react'
import Estado from './modules/estado/Estado'
import Evaluaciones from './modules/evaluaciones/Evaluaciones'
import Preguntas from './modules/preguntas/Preguntas'

export interface PilarDef {
  id: string
  name: string
  ico: string
  /** Ruta dentro de la app, sin barra inicial. */
  path: string
  Page?: ComponentType
  /** La pantalla es la de un módulo de src/modules: aquí solo se enlaza (no crea ruta propia ni sale «en preparación»). */
  enModulos?: boolean
}

export const pilares: PilarDef[] = [
  // Pendientes, calendario y diagnósticos viven dentro de Mi estado (0.43.0).
  { id: 'estado', name: 'Mi estado', ico: '📋', path: 'estado', Page: Estado },
  { id: 'analiticas', name: 'Analíticas', ico: '🧪', path: 'analiticas' },
  { id: 'microbiota', name: 'Microbiota', ico: '🦠', path: 'microbiota' },
  // Biohacking es un módulo diario (src/modules) que se abre desde aquí; su ruta la crea la lista de módulos.
  { id: 'biohacking', name: 'Biohacking', ico: '🌙', path: 'biohacking', enModulos: true },
  { id: 'preguntas', name: 'Preguntas', ico: '💬', path: 'preguntas', Page: Preguntas },
  { id: 'evaluaciones', name: 'Evaluaciones', ico: '📊', path: 'evaluaciones', Page: Evaluaciones },
]
