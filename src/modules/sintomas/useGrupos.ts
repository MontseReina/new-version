import { useEffect } from 'react'
import { useSettings } from '../../store/useSettings'
import { conGruposNuevos, gruposDe, type SintCfg } from './logica'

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
