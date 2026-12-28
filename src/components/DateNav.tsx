import { useNavigate } from 'react-router-dom'
import { addDays, fmtDate, todayStr } from '../lib/dates'
import type { ReactNode } from 'react'
import { Icono } from './Icono'

/** Barra ‹ fecha › compartida por Diario, Nutrición, Hidratación y Biohacking. */
export function DateNav({ date, base, sub }: { date: string; base: string; sub?: ReactNode }) {
  const nav = useNavigate()
  return (
    <div className="row between" style={{ marginBottom: '.6rem' }}>
      <button className="btn ghost flecha" aria-label="Día anterior" onClick={() => nav(`${base}/${addDays(date, -1)}`)}><Icono n="anterior" /></button>
      <div style={{ textAlign: 'center' }}>
        <strong>{date === todayStr() ? 'Hoy' : fmtDate(date)}</strong>
        {sub && <div className="muted small">{sub}</div>}
      </div>
      <button className="btn ghost flecha" aria-label="Día siguiente" disabled={date >= todayStr()} onClick={() => nav(`${base}/${addDays(date, 1)}`)}><Icono n="siguiente" /></button>
    </div>
  )
}
