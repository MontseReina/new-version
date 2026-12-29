import { useEffect } from 'react'
import { addDays, todayStr } from '../../lib/dates'
import { diasAnotados, listDaily, saveDaily } from '../../store/repo'
import { useDaily, type SaveState } from '../../store/useDaily'
import { useSettings } from '../../store/useSettings'
import type { SintDia } from '../sintomas/logica'
import { useGrupos } from '../sintomas/useGrupos'
import { cuboAuto, diaCerrado, type SamaCfg, type SamaDia } from './logica'

/** Mantiene el cubo de SAMA al día con lo que se anota en Signos y síntomas (0.54.0), desde las pantallas que escriben
 *  el registro `sintomas`. Solo actúa con los dos registros y los ajustes ya cargados, para no pisar nada a medias. */
export function useCuboAuto(date: string, sint: SintDia, estadoSint: SaveState) {
  const { value: d, set, state } = useDaily<SamaDia>('sama', date)
  const [cfg] = useSettings<SamaCfg>('sama')
  const { cfg: grupos, todos } = useGrupos()
  useEffect(() => {
    if (state === 'cargando' || state === 'error' || estadoSint === 'cargando' || estadoSint === 'error' || !cfg || !grupos) return
    const c = cuboAuto(d, sint, todos, cfg, diaCerrado(date, todayStr(), cfg))
    if (c) set(c)
  }, [d, sint, state, estadoSint, cfg, grupos, todos, set, date])
}

/** Días hacia atrás que se repasan al abrir la app. */
const REPASO = 14
let cerrando = false
let cerradoHasta = ''
/** Cierre de las 12 de la noche (0.54.0): al abrir la app, los días ya pasados quedan puntuados solos; lo que no esté
 *  marcado cuenta 0. Empieza el día en que se estrena (`cierre`): los días anteriores no se tocan. */
export function useCierreCubo() {
  const [cfg, saveCfg] = useSettings<SamaCfg>('sama')
  const { cfg: grupos, todos } = useGrupos()
  useEffect(() => {
    if (!cfg || !grupos) return
    const hoy = todayStr()
    if (!cfg.cierre) { void saveCfg({ cierre: hoy }).catch(() => {}); return }
    if (cerrando || cerradoHasta === hoy) return
    const desde = cfg.cierre > addDays(hoy, -REPASO) ? cfg.cierre : addDays(hoy, -REPASO)
    const hasta = addDays(hoy, -1)
    if (desde > hasta) { cerradoHasta = hoy; return }
    cerrando = true
    void (async () => {
      try {
        const [s, m, usados] = await Promise.all([listDaily<SintDia>('sintomas', desde, hasta), listDaily<SamaDia>('sama', desde, hasta), diasAnotados(desde, hasta)])
        const sint = new Map(s.map((x) => [x.day, x.value]))
        const sama = new Map(m.map((x) => [x.day, x.value]))
        for (let day = desde; day <= hasta; day = addDays(day, 1)) {
          const d = sama.get(day) ?? {}
          const c = cuboAuto(d, sint.get(day) ?? {}, todos, cfg, true, usados.has(day))
          if (c) await saveDaily('sama', day, { ...d, ...c })
        }
        cerradoHasta = hoy
      } catch { /* sin conexión: se intentará la próxima vez */ } finally { cerrando = false }
    })()
  }, [cfg, grupos, todos, saveCfg])
}
