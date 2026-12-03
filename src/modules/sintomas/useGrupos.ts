import { useEffect } from 'react'
import { useSettings } from '../../store/useSettings'
import { listDaily, saveDaily } from '../../store/repo'
import { conGruposNuevos, gruposDe, opcionesMadrugada, pasarAMadrugada, type SintCfg, type SintDia } from './logica'

/** Las novedades de grupos se añaden una sola vez por sesión, aunque se abran varias pantallas. */
let anadidos = false

/** Ajustes de los grupos de síntomas, con las novedades de cada versión añadidas una vez.
 *  Lo usan Disautonomía, Signos y síntomas y Ciclo menstrual. */
export function useGrupos() {
  const [cfg, saveCfg] = useSettings<SintCfg>('sintomas')
  useEffect(() => {
    const nuevos = conGruposNuevos(cfg)
    if (!nuevos || anadidos) return
    anadidos = true
    void saveCfg(nuevos)
  }, [cfg, saveCfg])
  return { cfg, saveCfg, todos: gruposDe(cfg) }
}

/** Repaso de la 0.40.0, una sola vez por usuaria: los episodios de disautonomía nocturna con hora de las 00:01 a las 11:59
 *  pasan a «Disautonomía de madrugada» en el día en que están anotados. Al terminar, si cambió algo, recarga la app para
 *  que ninguna pantalla abierta guarde encima la copia anterior del día. */
export const DATOS_0400 = 'datos-0.40.0-madrugada'
let repasando = false
export function usePasoMadrugada() {
  const { cfg, saveCfg, todos } = useGrupos()
  useEffect(() => {
    if (!cfg || repasando || (cfg.extras ?? []).includes(DATOS_0400)) return
    const o = opcionesMadrugada(todos)
    if (!o) return
    if (!o.madrugada) return // se espera a que se añada la opción (useGrupos)
    repasando = true
    const op = { grupo: o.grupo, nocturna: o.nocturna, madrugada: o.madrugada }
    void (async () => {
      try {
        const dias = await listDaily<SintDia>('sintomas', '2000-01-01', '2100-12-31')
        let cambiados = 0
        for (const d of dias) {
          const r = pasarAMadrugada(d.value, op)
          if (!r) continue
          await saveDaily('sintomas', d.day, r.dia)
          cambiados++
        }
        await saveCfg({ extras: [...(cfg.extras ?? []), DATOS_0400] })
        if (cambiados) window.location.reload()
      } catch {
        repasando = false // sin conexión: se intentará la próxima vez
      }
    })()
  }, [cfg, saveCfg, todos])
}

/** Sin interfaz: solo lanza el repaso al abrir la app. */
export function PasoMadrugada() { usePasoMadrugada(); return null }
