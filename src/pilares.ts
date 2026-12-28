/**
 * Pilares: apartados que no se rellenan a diario. Aparecen al pie de Inicio y en la pestaña «Pilares».
 * Un pilar sin `Page` se muestra como «en preparación».
 */
import type { ComponentType } from 'react'
import Estado from './modules/estado/Estado'
import Evaluaciones from './modules/evaluaciones/Evaluaciones'
import Preguntas from './modules/preguntas/Preguntas'
import { PesoPagina } from './modules/nutricion/Peso'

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
  // Analíticas, Microbiota y Biohacking salen de Pilares en la 0.51.0: lo que hace lo anota en Mi estado › «Qué hago».
  // La pantalla de Biohacking y sus datos siguen en src/modules (ruta /biohacking), sin enlace.
  // Peso y composición corporal: pilar propio desde la 0.51.0 (antes, plegado al final de Nutrición e hidratación).
  { id: 'peso', name: 'Peso', ico: '⚖️', path: 'peso', Page: PesoPagina },
  { id: 'preguntas', name: 'Preguntas', ico: '💬', path: 'preguntas', Page: Preguntas },
  { id: 'evaluaciones', name: 'Evaluaciones', ico: '📊', path: 'evaluaciones', Page: Evaluaciones },
]
