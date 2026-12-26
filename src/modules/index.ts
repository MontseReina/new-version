import type { ComponentType } from 'react'
import Biohacking from './biohacking/Biohacking'
import Hidratacion from './hidratacion/Hidratacion'
import { ResumenHidratacion } from './hidratacion/Resumen'
import Nutricion from './nutricion/Nutricion'
import Oura from './oura/Oura'
import { ResumenNutricion } from './nutricion/Resumen'
import Disautonomia from './sintomas/Disautonomia'
import Ejercicio from './ejercicio/Ejercicio'
import Emocional from './emocional/Emocional'
import Sama from './sama/Sama'
import Signos from './sintomas/Signos'
import Sintomas from './sintomas/Sintomas'
import { ResumenSintomas } from './sintomas/Resumen'
import Suplementos from './suplementos/Suplementos'
import { ResumenSuplementos } from './suplementos/Resumen'

/**
 * Registro de módulos. Cada módulo vive en su carpeta dentro de src/modules y se da de alta aquí.
 * La navegación, las rutas y los «Objetivos de hoy» de Inicio se generan a partir de esta lista.
 * Un módulo sin `Page` aparece en la navegación como «en preparación».
 */
export interface ModuleDef {
  /** Identificador; coincide con el valor de `module` en la base de datos. */
  id: string
  name: string
  ico: string
  /** Ruta dentro de la app, sin barra inicial. Admite /:date. */
  path: string
  Page?: ComponentType
  /** Estado del objetivo de hoy, para Inicio. */
  Resumen?: ComponentType<{ day: string }>
  /** Fuera de la barra de áreas: su pantalla sigue abierta por su ruta (Hidratación vive dentro de Nutrición e hidratación;
   *  Biohacking se abre desde Pilares). */
  oculto?: boolean
}

export const modules: ModuleDef[] = [
  { id: 'disautonomia', name: 'Disautonomía', ico: '🫀', path: 'disautonomia', Page: Disautonomia },
  { id: 'sama', name: 'SAMA', ico: '🪣', path: 'sama', Page: Sama },
  { id: 'signos', name: 'Signos y síntomas', ico: '🩺', path: 'signos', Page: Signos },
  { id: 'sintomas', name: 'Ciclo menstrual', ico: '🌸', path: 'sintomas', Page: Sintomas, Resumen: ResumenSintomas },
  { id: 'oura', name: 'Oura Ring y Nurosym', ico: '💍', path: 'oura', Page: Oura },
  { id: 'suplementos', name: 'Suplementos', ico: '💊', path: 'suplementos', Page: Suplementos, Resumen: ResumenSuplementos },
  { id: 'nutricion', name: 'Nutrición e hidratación', ico: '🥣', path: 'nutricion', Page: Nutricion, Resumen: ResumenNutricion },
  { id: 'hidratacion', name: 'Hidratación', ico: '💧', path: 'hidratacion', Page: Hidratacion, Resumen: ResumenHidratacion, oculto: true },
  { id: 'ejercicio', name: 'Ejercicio', ico: '🏃', path: 'ejercicio', Page: Ejercicio },
  { id: 'emocional', name: 'Emocional', ico: '❤️🧠', path: 'emocional', Page: Emocional },
  { id: 'biohacking', name: 'Biohacking', ico: '🌙', path: 'biohacking', Page: Biohacking, oculto: true },
]
