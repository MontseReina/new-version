import { Ico } from './Icono'
import { useEffect, useState, type ReactNode } from 'react'

/** Piezas de interfaz compartidas (mismas que en Huma). */

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <div className="muted small">{hint}</div>}
    </label>
  )
}

export function Stepper({ value, onChange, min = 0, max = 99, step = 1 }: { value: number | null | undefined; onChange: (v: number | null) => void; min?: number; max?: number; step?: number }) {
  const v = value ?? null
  return (
    <div className="stepper">
      <button type="button" aria-label="Quitar uno" onClick={() => onChange(Math.max(min, (v ?? 0) - step))}>−</button>
      <input type="number" inputMode="decimal" value={v ?? ''} onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))} />
      <button type="button" aria-label="Añadir uno" onClick={() => onChange(Math.min(max, (v ?? 0) + step))}>+</button>
    </div>
  )
}

/** Desplegables que cambian cómo está montada la pantalla (no datos del día): van en otro color y con su icono (0.66.0). */
const esAjuste = (t: ReactNode) => typeof t === 'string' && /^(Editar|Cambiar|Mis horarios y reglas|Mis objetivos)/.test(t)

export function Section({ title, children, open, right }: { title: ReactNode; children: ReactNode; open?: boolean; right?: ReactNode }) {
  return (
    <details className={'section' + (esAjuste(title) ? ' ajuste' : '')} open={open}>
      <summary>
        <span>{esAjuste(title) && <Ico n="ajustes" />}{title}</span>
        {right}
      </summary>
      <div className="body">{children}</div>
    </details>
  )
}

/** Sección plegable que recuerda en este dispositivo si se dejó abierta o cerrada. */
export function Plegable({ id, title, children, abierto = false, right }: { id: string; title: ReactNode; children: ReactNode; abierto?: boolean; right?: ReactNode }) {
  const k = 'nv-plegable-' + id
  const [open, setOpen] = useState(() => {
    try { const v = localStorage.getItem(k); return v == null ? abierto : v === '1' } catch { return abierto }
  })
  return (
    <details className={'section' + (esAjuste(title) ? ' ajuste' : '')} open={open} onToggle={(e) => {
      const o = e.currentTarget.open
      setOpen(o)
      try { localStorage.setItem(k, o ? '1' : '0') } catch { /* sin almacenamiento */ }
    }}>
      <summary><span>{esAjuste(title) && <Ico n="ajustes" />}{title}</span>{right}</summary>
      <div className="body">{children}</div>
    </details>
  )
}

export function Toast({ msg }: { msg: string }) {
  const [show, setShow] = useState(true)
  useEffect(() => {
    setShow(true)
    const t = setTimeout(() => setShow(false), 1800)
    return () => clearTimeout(t)
  }, [msg])
  if (!show || !msg) return null
  return <div className="toast">{msg}</div>
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>
}

export type TriState = 'si' | 'no' | 'np' | null
/** Un toque: ✓ hecho · dos: ✗ no hecho · tres: NP no precisa · cuatro: vuelve a vacío. */
export const nextTri = (v: TriState): TriState => (v === null || v === undefined ? 'si' : v === 'si' ? 'no' : v === 'no' ? 'np' : null)
export function TriButton({ value, onChange, label }: { value: TriState; onChange: (v: TriState) => void; label?: string }) {
  const txt = value === 'si' ? '✓' : value === 'no' ? '✗' : value === 'np' ? 'NP' : '○'
  const title = value === 'si' ? 'Hecho' : value === 'no' ? 'No hecho' : value === 'np' ? 'No precisa' : 'Sin marcar'
  return (
    <button type="button" className={'tri ' + (value ?? 'vacio')} title={`${label ? label + ': ' : ''}${title} · toca para cambiar`} aria-label={`${label ?? ''} ${title}`} onClick={() => onChange(nextTri(value))}>
      {txt}
    </button>
  )
}

/** ¿Está el día sin nada anotado? Para no decir «Guardado» de un día vacío (0.51.0). */
export const diaVacio = (d: unknown) => !d || (typeof d === 'object' && Object.keys(d as object).length === 0)
