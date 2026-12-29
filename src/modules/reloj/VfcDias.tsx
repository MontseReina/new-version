import { useEffect, useMemo, useState } from 'react'
import { Plegable } from '../../components/ui'
import { addDays, fmtDate } from '../../lib/dates'
import { listDaily, type Daily } from '../../store/repo'
import { useSettings } from '../../store/useSettings'
import type { OuraDia } from '../oura/tipos'
import { episodiosDe, gruposDe, sigla, type SintCfg, type SintDia } from '../sintomas/logica'
import type { RelojDia } from './tipos'
import { Ico } from '../../components/Icono'

const PERIODOS: [number, string][] = [[7, '7 días'], [14, '14 días'], [30, '30 días'], [60, '60 días']]
const media = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null)

/**
 * Variabilidad de la frecuencia cardíaca día a día (desde la 0.37.0): la de la noche de Oura y la media del día
 * del reloj, con los episodios de cada día al lado. Abajo, la media de los días con episodio frente a los días sin él
 * y la de la víspera, para ver si la VFC baja antes de las disautonomías. Que coincida no demuestra la causa.
 */
export function VfcDias({ hasta }: { hasta: string }) {
  const [dias, setDias] = useState(7)
  const desde = addDays(hasta, -(dias - 1))
  const [datos, setDatos] = useState<{ oura: Daily<OuraDia>[]; reloj: Daily<RelojDia>[]; sint: Daily<SintDia>[] } | null>(null)
  const [cfg] = useSettings<SintCfg>('sintomas')
  useEffect(() => {
    let alive = true
    setDatos(null)
    Promise.all([listDaily<OuraDia>('oura', desde, hasta), listDaily<RelojDia>('reloj', desde, hasta), listDaily<SintDia>('sintomas', desde, hasta)])
      .then(([oura, reloj, sint]) => { if (alive) setDatos({ oura, reloj, sint }) }, () => { if (alive) setDatos({ oura: [], reloj: [], sint: [] }) })
    return () => { alive = false }
  }, [desde, hasta])

  const res = useMemo(() => {
    if (!datos) return null
    const o = new Map(datos.oura.map((r) => [r.day, r.value.noche?.vfc_media ?? null]))
    const w = new Map(datos.reloj.map((r) => [r.day, media((r.value.vfc ?? []).map((p) => p[1]))]))
    const eps = episodiosDe(gruposDe(cfg), datos.sint)
    const filas = Array.from({ length: dias }, (_, i) => addDays(hasta, -i)).map((day) => {
      const e = eps.filter((x) => x.dia === day)
      const gs = e.map((x) => x.gravedad).filter((g): g is number => g != null)
      return { day, oura: o.get(day) ?? null, reloj: w.get(day) ?? null, eps: e.length, siglas: [...new Set(e.flatMap((x) => x.tipos.map(sigla)))].join(' '), grav: gs.length ? Math.max(...gs) : null }
    })
    const con = filas.filter((f) => f.eps), sin = filas.filter((f) => !f.eps)
    const vispera = con.map((f) => filas.find((x) => x.day === addDays(f.day, -1))).filter((f): f is (typeof filas)[number] => !!f && !f.eps)
    const resumen = (k: 'oura' | 'reloj') => ({
      con: media(con.map((f) => f[k]).filter((v): v is number => v != null)),
      sin: media(sin.map((f) => f[k]).filter((v): v is number => v != null)),
      vispera: media(vispera.map((f) => f[k]).filter((v): v is number => v != null)),
    })
    const max = Math.max(1, ...filas.flatMap((f) => [f.oura ?? 0, f.reloj ?? 0]))
    return { filas, max, oura: resumen('oura'), reloj: resumen('reloj'), nCon: con.length }
  }, [datos, cfg, dias, hasta])

  const ms = (v: number | null) => (v == null ? '—' : `${v} ms`)
  const [nota, setNota] = useState(false)
  return (
    <Plegable id="vfc-dias" title={<><Ico n="sube" /> Variabilidad (VFC) por días</>} abierto>
      <div className="seg sm" role="group" aria-label="Periodo">
        {PERIODOS.map(([n, l]) => <button type="button" key={n} className={dias === n ? 'on' : ''} aria-pressed={dias === n} onClick={() => setDias(n)}>{l}</button>)}
      </div>
      {!res ? <p className="muted small">Cargando…</p> : (
        <>
          <div className="table-wrap" style={{ marginTop: '.6rem' }}>
            <table className="table vfc-resumen">
              <thead><tr><th></th><th>Con episodio</th><th>Víspera</th><th>Sin episodio</th></tr></thead>
              <tbody>
                <tr><td><strong>Oura</strong> <span className="muted small">(noche)</span></td><td>{ms(res.oura.con)}</td><td>{ms(res.oura.vispera)}</td><td>{ms(res.oura.sin)}</td></tr>
                <tr><td><strong>Reloj</strong> <span className="muted small">(media del día)</span></td><td>{ms(res.reloj.con)}</td><td>{ms(res.reloj.vispera)}</td><td>{ms(res.reloj.sin)}</td></tr>
              </tbody>
            </table>
          </div>
          <div className="row between" style={{ flexWrap: 'nowrap', marginTop: '.4rem' }}>
            <span className="muted small">{res.nCon ? `${res.nCon} ${res.nCon === 1 ? 'día' : 'días'} con episodio en el periodo.` : 'Ningún episodio en el periodo.'}</span>
            <button type="button" className={'nl-ayuda' + (nota ? ' on' : '')} aria-label={nota ? 'Cerrar la explicación' : 'Ver la explicación'} aria-expanded={nota} onClick={() => setNota(!nota)}>{nota ? '×' : '?'}</button>
          </div>
          {nota && <p className="nl-nota">«Víspera»: el día anterior a un episodio. Una VFC más baja de lo habitual suele indicar más carga para el sistema nervioso. Compara cada aparato consigo mismo: Oura mide de noche y el reloj en lecturas sueltas, y sus cifras no son intercambiables.</p>}
          <div className="vfc-dias">
            {res.filas.map((f) => (
              <div key={f.day} className={'vfc-fila' + (f.eps ? ' con-ep' : '')}>
                <span className="vfc-dia small">{fmtDate(f.day)}</span>
                <span className="vfc-barras">
                  <span className="vfc-barra oura" style={{ width: f.oura ? (f.oura / res.max) * 100 + '%' : 0 }} title={`Oura ${ms(f.oura)}`} />
                  <span className="vfc-barra reloj" style={{ width: f.reloj ? (f.reloj / res.max) * 100 + '%' : 0 }} title={`Reloj ${ms(f.reloj)}`} />
                </span>
                <span className="vfc-val small"><span className="vfc-o">{f.oura ?? '—'}</span> · <span className="vfc-r">{f.reloj ?? '—'}</span></span>
                <span className="vfc-ep small">{f.eps ? `${f.siglas}${f.grav != null ? ` ${f.grav}` : ''}` : ''}</span>
              </div>
            ))}
          </div>
          <p className="muted small"><span className="vfc-leyenda oura" /> Oura (noche) · <span className="vfc-leyenda reloj" /> reloj (media del día), en ms · a la derecha, los episodios del día con su intensidad.</p>
        </>
      )}
    </Plegable>
  )
}
