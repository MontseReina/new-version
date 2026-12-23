export const todayStr = () => toDateStr(new Date())
export function toDateStr(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
/** Hora local de ahora, HH:MM. */
export function nowHM() {
  const d = new Date()
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')
}
export function addDays(dateStr: string, n: number) {
  const d = new Date(dateStr + 'T12:00:00')
  d.setDate(d.getDate() + n)
  return toDateStr(d)
}
/** El mismo día `n` meses después; si ese mes no lo tiene, su último día. */
export function addMonths(dateStr: string, n: number) {
  const d = new Date(dateStr + 'T12:00:00')
  const dia = d.getDate()
  d.setDate(1)
  d.setMonth(d.getMonth() + n)
  d.setDate(Math.min(dia, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()))
  return toDateStr(d)
}
export function diffDays(a: string, b: string) {
  const da = new Date(a.slice(0, 10) + 'T12:00:00').getTime()
  const db = new Date(b.slice(0, 10) + 'T12:00:00').getTime()
  return Math.round((da - db) / 86400000)
}
export function weekStart(dateStr: string) {
  const d = new Date(dateStr + 'T12:00:00')
  const dow = (d.getDay() + 6) % 7 // lunes = 0
  d.setDate(d.getDate() - dow)
  return toDateStr(d)
}
export function fmtDate(s?: string | null) {
  if (!s) return '—'
  const d = new Date(s.length <= 10 ? s + 'T12:00:00' : s)
  return d.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })
}
export function fmtDateTime(s?: string | null) {
  if (!s) return '—'
  const d = new Date(s)
  return d.toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}
/** «martes 24 de noviembre». */
export function fmtLarga(s?: string | null) {
  if (!s) return '—'
  return new Date(s.slice(0, 10) + 'T12:00:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
}
