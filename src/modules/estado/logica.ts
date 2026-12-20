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
export type Cambio = { dia: string; estado: string; quien?: string | null }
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
  const antes = (f.historial ?? []).filter((c) => !(c.dia === hoy && !c.quien))
  const historial = [{ dia: hoy, estado }, ...antes]
  return { ...f, estado, historial, ...(l === 'pautas' && estado === 'marcha' && !f.inicio ? { inicio: hoy } : {}) }
}

/** Fichas por grupo, en el orden en que aparecen. */
export function porGrupo<T extends { grupo?: string | null }>(xs: T[], sinGrupo: string, orden: string[] = []): [string, T[]][] {
  const m = new Map<string, T[]>(orden.map((g) => [g, []]))
  for (const x of xs) { const g = x.grupo?.trim() || sinGrupo; m.set(g, [...(m.get(g) ?? []), x]) }
  return [...m].filter(([, v]) => v.length)
}

/* ── Carga por enlace ─────────────────────────────────────────────────────────────────────── */
export type PendienteCarga = {
  id: string; titulo: string; prioridad: 'normal' | 'importante' | 'urgente'; dia?: string | null
  grupo?: string | null; situacion?: string | null; notas?: string | null
}
export type Carga = { estado: EstadoCfg; pendientes: PendienteCarga[] }
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/
const esFicha = (l: Lista) => (f: unknown): f is Ficha => {
  const x = f as Ficha | null
  return !!x && typeof x.id === 'string' && typeof x.nombre === 'string' && (!x.estado || estadosDe(l).some(([k]) => k === x.estado))
}
export function leerCarga(texto: string): Carga | null {
  try {
    const o = JSON.parse(texto) as { estado?: EstadoCfg; pendientes?: PendienteCarga[] }
    const e = o.estado
    if (!e || typeof e !== 'object') return null
    if (!(e.diagnosticos ?? []).every(esFicha('diagnosticos')) || !(e.pautas ?? []).every(esFicha('pautas'))) return null
    if (!(e.dudas ?? []).every((d) => typeof d?.id === 'string' && typeof d.texto === 'string')) return null
    const ps = o.pendientes ?? []
    if (!ps.every((p) => UUID.test(p?.id) && typeof p.titulo === 'string' && ['normal', 'importante', 'urgente'].includes(p.prioridad) && (!p.dia || /^\d{4}-\d\d-\d\d$/.test(p.dia)))) return null
    return { estado: e, pendientes: ps }
  } catch { return null }
}
/** Une lo que trae el enlace con lo que ya hay: lo que ella ya tiene (mismo id) no se toca. */
export function unir(cfg: EstadoCfg, e: EstadoCfg): EstadoCfg {
  const mas = <T extends { id: string }>(a: T[] = [], b: T[] = []) => [...a, ...b.filter((x) => !a.some((y) => y.id === x.id))]
  return {
    revision: (cfg.revision?.dia ?? '') >= (e.revision?.dia ?? '') ? cfg.revision ?? e.revision ?? {} : { ...cfg.revision, ...e.revision },
    diagnosticos: mas(cfg.diagnosticos, e.diagnosticos), pautas: mas(cfg.pautas, e.pautas), dudas: mas(cfg.dudas, e.dudas),
    grupos_pendientes: [...new Set([...(cfg.grupos_pendientes ?? []), ...(e.grupos_pendientes ?? [])])],
    pies: { ...e.pies, ...cfg.pies },
  }
}
