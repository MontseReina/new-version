/**
 * Mi estado (0.43.0): diagnósticos con su etiqueta, lo que está haciendo y dudas por confirmar.
 * Todo vive en los ajustes de la usuaria (sección `estado`); aquí no hay ningún dato personal.
 * Los pendientes y las citas siguen en sus módulos (`pendientes` y `calendario`): esta pantalla solo los enseña.
 */
export type EstadoDx = 'confirmado' | 'sospecha' | 'estudio' | 'descartado'
export const ESTADOS_DX: [EstadoDx, string][] = [['confirmado', 'Confirmado'], ['sospecha', 'Sospecha alta'], ['estudio', 'En estudio'], ['descartado', 'Descartado']]
export type EstadoPauta = 'marcha' | 'pautado' | 'confirmar' | 'espera' | 'suspendido'
export const ESTADOS_PAUTA: [EstadoPauta, string][] = [['marcha', 'En marcha'], ['pautado', 'Pautado sin empezar'], ['confirmar', 'Por confirmar'], ['espera', 'En espera'], ['suspendido', 'Suspendido']]

/** Un cambio de estado, del más reciente al más antiguo. `quien` es quien lo indica; vacío = ella. */
export type Cambio = { dia: string; estado: string; quien?: string | null; efecto?: Efecto | null }
/** Si le funciona, según ella (0.44.0). Solo en lo que está en marcha. */
export type Efecto = 'si' | 'medias' | 'no' | 'mal'
export const EFECTOS: [Efecto, string][] = [['si', 'Funciona'], ['medias', 'A medias'], ['no', 'No funciona'], ['mal', 'Me sienta mal']]
export const nombreEfecto = (e?: string | null) => EFECTOS.find(([k]) => k === e)?.[1] ?? ''
/** Apartado de Pendiente con lo que está en «Qué hago» sin empezar. */
export const GRUPO_INICIAR = 'Tratamiento pendiente de iniciar'
export const sinEmpezar = (f: Ficha) => f.estado === 'pautado' || f.estado === 'confirmar' || f.estado === 'espera'
export type Ficha = {
  id: string
  nombre: string
  /** Título del recuadro en el que sale (por ejemplo, de quién es el informe). */
  grupo?: string | null
  /** Sin estado = solo informativo (por ejemplo, qué vigilar). */
  estado?: string | null
  detalle?: string | null
  nota?: string | null
  /** Día en que empezó (solo en «Qué hago»). */
  inicio?: string | null
  efecto?: Efecto | null
  historial?: Cambio[]
}
export type Duda = { id: string; texto: string; nota?: string | null; cerrada?: string | null }
export type Revision = { dia?: string | null; medico?: string | null; altura_m?: number | null }
export type EstadoCfg = {
  revision?: Revision
  diagnosticos?: Ficha[]
  pautas?: Ficha[]
  dudas?: Duda[]
  /** Orden de los grupos de pendientes y texto al pie de un recuadro de «Qué hago». */
  grupos_pendientes?: string[]
  pies?: { [grupo: string]: string }
}
export type Lista = 'diagnosticos' | 'pautas'
export const estadosDe = (l: Lista): [string, string][] => (l === 'diagnosticos' ? ESTADOS_DX : ESTADOS_PAUTA)
export const nombreEstado = (l: Lista, e?: string | null) => estadosDe(l).find(([k]) => k === e)?.[1] ?? ''

export const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)

/** Cambia el estado y guarda el cambio en el historial. Si ya se cambió hoy, se queda el último de hoy. */
export function conEstado(l: Lista, f: Ficha, estado: string, hoy: string): Ficha {
  if (f.estado === estado) return f
  const antes = (f.historial ?? []).filter((c) => !(c.dia === hoy && !c.quien && !c.efecto))
  const historial = [{ dia: hoy, estado }, ...antes]
  return { ...f, estado, historial, ...(l === 'pautas' && estado === 'marcha' && !f.inicio ? { inicio: hoy } : {}) }
}

/** Anota si le funciona; tocar lo mismo lo quita. Queda en el historial con su fecha (uno por día). */
export function conEfecto(f: Ficha, e: Efecto, hoy: string): Ficha {
  const efecto = f.efecto === e ? null : e
  const antes = (f.historial ?? []).filter((c) => !(c.dia === hoy && c.efecto))
  return { ...f, efecto, historial: efecto ? [{ dia: hoy, estado: f.estado ?? '', efecto }, ...antes] : antes }
}

/** Fichas por grupo, en el orden en que aparecen. `fijos`: grupos que salen aunque estén vacíos. */
export function porGrupo<T extends { grupo?: string | null }>(xs: T[], sinGrupo: string, orden: string[] = [], fijos: string[] = []): [string, T[]][] {
  const m = new Map<string, T[]>(orden.map((g) => [g, []]))
  for (const x of xs) { const g = x.grupo?.trim() || sinGrupo; m.set(g, [...(m.get(g) ?? []), x]) }
  return [...m].filter(([g, v]) => v.length || fijos.includes(g))
}

/* ── Carga por enlace ─────────────────────────────────────────────────────────────────────── */
export type PendienteCarga = {
  id: string; titulo: string; prioridad: 'normal' | 'importante' | 'urgente'; dia?: string | null
  grupo?: string | null; situacion?: string | null; notas?: string | null; pide?: string | null; para?: string | null
}
/** `actualizar`: además de añadir, cambia lo que ya está (fichas por id, pendientes por título) y quita los pendientes de `quitar`. */
export type Carga = { estado: EstadoCfg; pendientes: PendienteCarga[]; actualizar: boolean; quitar: string[] }
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/
const esFicha = (l: Lista) => (f: unknown): f is Ficha => {
  const x = f as Ficha | null
  return !!x && typeof x.id === 'string' && typeof x.nombre === 'string' && (!x.estado || estadosDe(l).some(([k]) => k === x.estado))
}
export function leerCarga(texto: string): Carga | null {
  try {
    const o = JSON.parse(texto) as { estado?: EstadoCfg; pendientes?: PendienteCarga[]; actualizar?: boolean; quitar?: unknown }
    const e = o.estado
    if (!e || typeof e !== 'object') return null
    if (!(e.diagnosticos ?? []).every(esFicha('diagnosticos')) || !(e.pautas ?? []).every(esFicha('pautas'))) return null
    if (!(e.dudas ?? []).every((d) => typeof d?.id === 'string' && typeof d.texto === 'string')) return null
    const ps = o.pendientes ?? []
    if (!ps.every((p) => UUID.test(p?.id) && typeof p.titulo === 'string' && ['normal', 'importante', 'urgente'].includes(p.prioridad) && (!p.dia || /^\d{4}-\d\d-\d\d$/.test(p.dia)))) return null
    const actualizar = o.actualizar === true
    const quitar = actualizar && Array.isArray(o.quitar) ? o.quitar.filter((t): t is string => typeof t === 'string') : []
    return { estado: e, pendientes: ps, actualizar, quitar }
  } catch { return null }
}
/** Une lo que trae el enlace con lo que ya hay: lo que ella ya tiene (mismo id) no se toca. */
export function unir(cfg: EstadoCfg, e: EstadoCfg, actualizar = false): EstadoCfg {
  // Al actualizar, una ficha que ya existe conserva siempre su estado, su historial, su fecha de inicio y si funciona.
  const suyo = ['estado', 'historial', 'inicio', 'efecto', 'cerrada']
  const cambio = <T extends { id: string }>(a: T, b?: T): T => (b ? { ...a, ...Object.fromEntries(Object.entries(b).filter(([k]) => !suyo.includes(k))) } : a)
  const mas = <T extends { id: string }>(a: T[] = [], b: T[] = []) => [...a.map((x) => (actualizar ? cambio(x, b.find((y) => y.id === x.id)) : x)), ...b.filter((x) => !a.some((y) => y.id === x.id))]
  return {
    revision: (cfg.revision?.dia ?? '') >= (e.revision?.dia ?? '') ? cfg.revision ?? e.revision ?? {} : { ...cfg.revision, ...e.revision },
    diagnosticos: mas(cfg.diagnosticos, e.diagnosticos), pautas: mas(cfg.pautas, e.pautas), dudas: mas(cfg.dudas, e.dudas),
    grupos_pendientes: actualizar && e.grupos_pendientes ? e.grupos_pendientes : [...new Set([...(cfg.grupos_pendientes ?? []), ...(e.grupos_pendientes ?? [])])],
    pies: actualizar ? { ...cfg.pies, ...e.pies } : { ...e.pies, ...cfg.pies },
  }
}
