/** Kilocalorías estimadas: las de los platos del menú (cifra guardada en los ajustes de cada plato) por la parte
 *  que se tomó. Son un suelo que alcanzar, nunca un tope. La referencia del día es la cifra pautada por
 *  nutrición clínica (`kcal_min`) o, sin ella, lo previsto en el menú de ese día. */
import { leerAlimentos, type Grupo, type Leido } from './alimentos'
import { aporte } from './bascula'
import { GRACIA_MIN, hecha, limite, modeloDe, platosDe, tomasDe, type Estado, type MenuHoy, type NutriCfg, type NutriDia, type PlatoModelo, type TomaDef, type TomaDia } from './logica'

export const PARTE: { [k in Estado]: number } = { entera: 1, tres_cuartos: 0.75, media: 0.5, tercio: 1 / 3, hecha: 1, no: 0 }
/** Por debajo de este porcentaje de lo previsto se avisa de que va por debajo. */
export const RANGO_POR_DEFECTO = 90

export interface KcalDia {
  /** Lo comido según lo registrado (sin las tomas de `sinDato`). */
  comido: number
  /** Tomas que no se pueden contar: «Otro» sin ningún alimento reconocido, sin decir cuánto, o un plato sin cifra. */
  sinDato: string[]
  /** Tomas con «Otro» en las que algún trozo no se ha reconocido: cuentan solo lo reconocido. */
  enParte: string[]
  /** Lo previsto en el menú del día entero. `null` si algún plato del menú no tiene cifra. */
  previsto: number | null
  /** Lo previsto en las tomas que ya deberían estar hechas (o que ya lo están). */
  previstoHasta: number | null
  /** La referencia del día: la cifra pautada o, sin ella, el menú. */
  referencia: number | null
  /** La referencia sale del menú (no hay cifra pautada). */
  deMenu: boolean
  /** Referencia para lo que va de día: la parte de la referencia que corresponde a las tomas que ya tocaban,
   *  sin las de `sinDato` (no se puede comparar lo que no se puede contar). */
  referenciaHasta: number | null
  /** La referencia del día entero sin las tomas de `sinDato`. */
  referenciaContable: number | null
}

/** Cantidad de cada parte del plato dibujado: nada, poca, la que toca y (hidratos) más de la que toca. */
const FACTOR_PLATO = { veg: [0, 0.5, 1], prot: [0, 0.5, 1], hid: [0, 0.5, 1, 1.5] } as const
const PARTE_DEL_PLATO: Partial<Record<Grupo, keyof typeof FACTOR_PLATO>> = { verdura: 'veg', proteina: 'prot', hidrato: 'hid' }

/**
 * Con el plato de ½ hidratos, la parte de hidratos que toca es el doble que en el plato clásico y la de verdura,
 * la mitad. Las kilocalorías de los platos del menú están calculadas con sus recetas (plato clásico), así que lo
 * marcado se multiplica por estas proporciones.
 */
const ESCALA_MODELO: { [m in PlatoModelo]: { veg: number; prot: number; hid: number } } = {
  verdura: { veg: 1, prot: 1, hid: 1 },
  hidratos: { veg: 0.5, prot: 1, hid: 2 },
}

/** Parte que se tomó de cada zona del plato dibujado (1 si no se ha marcado), según el plato que se sigue. */
export function factoresPlato(x?: TomaDia, modelo: PlatoModelo = 'verdura') {
  const esc = ESCALA_MODELO[modelo]
  const f = (k: keyof typeof FACTOR_PLATO): number | null => { const n = x?.plato?.[k]; return n == null ? null : ((FACTOR_PLATO[k] as readonly number[])[n] ?? 1) * esc[k] }
  const veg = f('veg'), prot = f('prot'), hid = f('hid')
  const marcados = [veg, prot, hid].filter((v): v is number => v != null)
  // Aceite y salsas van con todo el plato: se cuentan en la proporción media de lo marcado.
  const resto = marcados.length ? marcados.reduce((s, v) => s + v, 0) / marcados.length : 1
  return { veg: veg ?? 1, prot: prot ?? 1, hid: hid ?? 1, resto }
}

/** Kilocalorías del plato principal de una toma con plato dibujado, según lo marcado en el plato. */
export function kcalConPlato(cfg: NutriCfg, id: string, x?: TomaDia): number | null {
  const p = cfg.platos?.[id]
  if (p?.kcal == null) return null
  const f = factoresPlato(x, modeloDe(cfg, x))
  if (!p.partes) return p.kcal * f.resto
  const veg = p.partes.veg ?? 0, prot = p.partes.prot ?? 0, hid = p.partes.hid ?? 0
  const resto = Math.max(0, 1 - veg - prot - hid)
  return p.kcal * (veg * f.veg + prot * f.prot + hid * f.hid + resto * f.resto)
}

export interface LeidoContado extends Leido {
  protContada: number
  /** Parte que se cuenta: la del plato dibujado (comida y cena) o la de Entera, ¾ o Media. 1 si se escribió un número. */
  factor: number
  /** De dónde sale el factor. */
  segun: 'numero' | 'plato' | 'toma' | null
  kcalContadas: number
}

/** Kilocalorías de lo escrito en «Otro»: cada alimento por su ración casera (o por el número escrito) y por la
 *  cantidad marcada en el plato dibujado (verdura, proteína, hidratos) o, si no, en Entera, ¾ o Media. */
export function kcalOtro(t: TomaDef, x?: TomaDia, modelo: PlatoModelo = 'verdura'): { items: LeidoContado[]; sinReconocer: string[]; total: number; prot: number } {
  const { leidos, sinReconocer } = leerAlimentos(x?.otro ?? '', { plato: !!t.plato })
  const deToma = x?.estado && x.estado !== 'no' ? PARTE[x.estado] : 1
  const items = leidos.map((l): LeidoContado => {
    if (l.conNumero) return { ...l, factor: 1, segun: 'numero', kcalContadas: l.kcal, protContada: l.prot }
    const parte = t.plato ? PARTE_DEL_PLATO[l.alimento.grupo] : undefined
    const nivel = parte ? x?.plato?.[parte] : null
    const factor = parte && nivel != null ? (FACTOR_PLATO[parte][nivel] ?? 1) * ESCALA_MODELO[modelo][parte] : deToma
    const segun = parte && nivel != null ? 'plato' : deToma !== 1 ? 'toma' : null
    return { ...l, factor, segun, kcalContadas: Math.round(l.kcal * factor), protContada: l.prot * factor }
  })
  return { items, sinReconocer, total: items.reduce((s, i) => s + i.kcalContadas, 0), prot: items.reduce((s, i) => s + i.protContada, 0) }
}

const kcalDePlatos = (cfg: NutriCfg, ids: string[]) => {
  let s = 0
  for (const id of ids) { const k = cfg.platos?.[id]?.kcal; if (k == null) return null; s += k }
  return s
}

/** Kilocalorías de un día. `ahoraMin` = minutos del día para «lo que va de día»; `null` = el día entero. */
export function kcalDia(cfg: NutriCfg, d: NutriDia, menu: MenuHoy, ahoraMin: number | null): KcalDia {
  let comido = 0, previsto: number | null = 0, hasta: number | null = 0, fuera = 0
  const sinDato: string[] = [], enParte: string[] = []
  for (const t of tomasDe(cfg, d)) {
    const x = d.tomas?.[t.id]
    const delMenu = kcalDePlatos(cfg, platosDe(cfg, menu, t.id).map((p) => p.id))
    previsto = previsto == null || delMenu == null ? null : previsto + delMenu
    const tocaba = hecha(x) || x?.estado === 'no' || ahoraMin == null || (limite(t) != null && ahoraMin >= limite(t)! + GRACIA_MIN)
    if (tocaba) hasta = hasta == null || delMenu == null ? null : hasta + delMenu

    if (!x || x.estado === 'no' || !hecha(x)) continue
    if (x.alim?.length) {
      // Báscula (0.42.0): cada alimento por su ración, más lo escrito aparte.
      // 0.68.0: por la parte que se ha comido (Todo, tres cuartos, la mitad o un tercio); sin marcar, todo.
      const a = aporte(x.alim), o = kcalOtro(t, { otro: x.otro })
      comido += (a.kcal + o.total) * (x.estado && x.estado !== 'hecha' ? PARTE[x.estado] : 1)
      if (a.sinEstimar.length || o.sinReconocer.length) enParte.push(t.nombre)
      continue
    }
    if (x.otro?.trim()) {
      // «Otro» sustituye a lo del menú: cuenta lo que se reconoce de lo escrito.
      const o = kcalOtro(t, x, modeloDe(cfg, x))
      if (!o.items.length) { sinDato.push(t.nombre); fuera += delMenu ?? 0; continue }
      if (o.sinReconocer.length) enParte.push(t.nombre)
      comido += o.total
      continue
    }
    if (!x.estado) { sinDato.push(t.nombre); fuera += delMenu ?? 0; continue }
    const todos = x.platos?.length ? x.platos : platosDe(cfg, menu, t.id).map((p) => p.id)
    if (x.estado === 'hecha') {
      // Comida y cena: el primer plato (o todos, si la toma no lleva postre) según el plato dibujado; el postre, entero si se tomó.
      let k: number | null = 0
      todos.forEach((id, i) => {
        if (k == null) return
        const esPostre = !!t.postre && i > 0
        if (esPostre && x.postre?.[id] === 'no') return
        const v = esPostre ? cfg.platos?.[id]?.kcal ?? null : kcalConPlato(cfg, id, x)
        k = v == null ? null : k + v
      })
      if (k == null) { sinDato.push(t.nombre); fuera += delMenu ?? 0; continue }
      comido += k
      continue
    }
    const k = kcalDePlatos(cfg, todos.filter((id) => x.postre?.[id] !== 'no'))
    if (k == null) { sinDato.push(t.nombre); fuera += delMenu ?? 0; continue }
    comido += k * PARTE[x.estado]
  }
  const min = cfg.kcal_min || null
  const referencia = min ?? previsto
  // Las cifras de referencia se reparten entre las tomas en la proporción del menú.
  const parte = (kcalMenu: number | null) => (referencia == null || previsto == null || kcalMenu == null ? null : previsto ? Math.round(referencia * (Math.max(0, kcalMenu) / previsto)) : 0)
  return {
    comido: Math.round(comido), sinDato, enParte, previsto, previstoHasta: hasta, referencia, deMenu: !min,
    referenciaHasta: parte(hasta == null ? null : hasta - fuera), referenciaContable: parte(previsto == null ? null : previsto - fuera),
  }
}

export const fmtKcal = (n: number) => Math.round(n).toLocaleString('es-ES')

export interface ProtDia {
  /** Gramos de proteína de lo registrado (sin las tomas de `sinDato`). */
  comida: number
  /** Tomas hechas que no se pueden contar: un plato sin cifra de proteína o «Otro» sin nada reconocido. */
  sinDato: string[]
}

/** Proteína del día, contada como las kilocalorías: lo del menú por la parte que se tomó (en comida y cena,
 *  la parte de proteína del plato dibujado; el postre, entero si se tomó) y lo escrito en «Otro» por alimento. */
export function protDia(cfg: NutriCfg, d: NutriDia, menu: MenuHoy): ProtDia {
  let comida = 0
  const sinDato: string[] = []
  for (const t of tomasDe(cfg, d)) {
    const x = d.tomas?.[t.id]
    if (!x || x.estado === 'no' || !hecha(x)) continue
    if (x.alim?.length) {
      const a = aporte(x.alim), o = kcalOtro(t, { otro: x.otro })
      comida += (a.prot + o.prot) * (x.estado && x.estado !== 'hecha' ? PARTE[x.estado] : 1)
      sinDato.push(...a.sinEstimar, ...o.sinReconocer)
      continue
    }
    if (x.otro?.trim()) {
      const o = kcalOtro(t, x, modeloDe(cfg, x))
      if (!o.items.length) sinDato.push(t.nombre)
      else comida += o.prot
      continue
    }
    if (!x.estado) { sinDato.push(t.nombre); continue }
    const todos = x.platos?.length ? x.platos : platosDe(cfg, menu, t.id).map((p) => p.id)
    const f = factoresPlato(x, modeloDe(cfg, x))
    let g: number | null = 0
    todos.forEach((id, i) => {
      if (g == null) return
      const esPostre = !!t.postre && i > 0
      if (esPostre && x.postre?.[id] === 'no') return
      const v = cfg.platos?.[id]?.prot_g
      if (v == null) { g = null; return }
      g += x.estado === 'hecha' ? (esPostre ? v : v * f.prot) : v * PARTE[x.estado!]
    })
    if (g == null) sinDato.push(t.nombre)
    else comida += g
  }
  return { comida, sinDato }
}
