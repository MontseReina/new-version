import { useEffect, useMemo, useState } from 'react'
import { Plegable } from '../../components/ui'
import { addDays, fmtDate, todayStr } from '../../lib/dates'
import { listDaily, type Daily } from '../../store/repo'
import { useSettings } from '../../store/useSettings'
import { colorDe, diaH, finToma, NOMBRE_COLOR, type ColorH } from '../nutricion/histamina'
import { menuDe, platosDe, tomasDe, type NutriCfg, type NutriDia } from '../nutricion/logica'
import { episodiosDe, gruposDe, type SintCfg, type SintDia } from '../sintomas/logica'

const PERIODOS: [number, string][] = [[30, '30 días'], [60, '60 días'], [90, '90 días']]
const COLORES: ColorH[] = ['verde', 'amarillo', 'rojo']
/** Ventana tras terminar una toma en la que se buscan síntomas: de 30 minutos a 4 horas. */
const DESDE_MIN = 30, HASTA_MIN = 240
const aMin = (h?: string | null) => { const m = /^(\d{1,2}):(\d{2})$/.exec(h ?? ''); return m ? Number(m[1]) * 60 + Number(m[2]) : null }
const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

type Suceso = { dia: string; min: number; que: string }

/**
 * Histamina y disautonomía (desde la 0.34.0): días verdes, amarillos y rojos frente a los días con episodio, y cada toma
 * frente a lo que pasó de 30 minutos a 4 horas después (episodios, «Siento taquicardia» y reacciones al comer).
 * Que coincidan no demuestra que una cosa cause la otra: sirve para ver patrones y llevarlos a consulta.
 */
export function HistaminaEpisodios() {
  const hoy = todayStr()
  const [dias, setDias] = useState(60)
  const desde = addDays(hoy, -(dias - 1))
  const [nutri, setNutri] = useState<Daily<NutriDia>[] | null>(null)
  const [sint, setSint] = useState<Daily<SintDia>[]>([])
  const [nCfg] = useSettings<NutriCfg>('nutricion')
  const [sCfg] = useSettings<SintCfg>('sintomas')
  useEffect(() => {
    let alive = true
    setNutri(null)
    Promise.all([listDaily<NutriDia>('nutricion', desde, hoy), listDaily<SintDia>('sintomas', desde, addDays(hoy, 1))]).then(
      ([n, s]) => { if (alive) { setNutri(n); setSint(s) } }, () => { if (alive) setNutri([]) },
    )
    return () => { alive = false }
  }, [desde, hoy])

  const res = useMemo(() => {
    if (!nutri || !nCfg) return null
    const sucesos: Suceso[] = []
    for (const e of episodiosDe(gruposDe(sCfg), sint)) { const m = aMin(e.hora); if (m != null) sucesos.push({ dia: e.dia, min: m, que: `${e.nombre}${e.gravedad != null ? ` (${e.gravedad}/10)` : ''}` }) }
    for (const d of sint) {
      for (const c of d.value.constantes ?? []) { const m = aMin(c.hora); if (c.taquicardia && m != null) sucesos.push({ dia: d.day, min: m, que: `taquicardia${c.fc ? ` ${c.fc} lpm` : ''}` }) }
      for (const r of d.value.reacciones ?? []) { const m = aMin(r.hora); if (m != null) sucesos.push({ dia: d.day, min: m, que: 'reacción al comer' }) }
    }
    const conEpisodio = new Set(episodiosDe(gruposDe(sCfg), sint).map((e) => e.dia))
    const porColor = Object.fromEntries(COLORES.map((c) => [c, { dias: 0, conEp: 0, tomas: 0, tomasCon: 0 }])) as { [k in ColorH]: { dias: number; conEp: number; tomas: number; tomasCon: number } }
    const seguidas: { dia: string; toma: string; color: ColorH; conH: string[]; tras: string[] }[] = []
    for (const r of nutri) {
      if (r.day > hoy) continue
      const menu = menuDe(nCfg, null, r.day)
      const h = diaH(nCfg, r.value, (t) => platosDe(nCfg, menu, t.id))
      if (!h.tomas) continue
      porColor[h.color].dias++
      if (conEpisodio.has(r.day)) porColor[h.color].conEp++
      for (const t of tomasDe(nCfg)) {
        const th = h.porToma[t.id]
        const fin = finToma(r.value.tomas?.[t.id])
        if (!th || fin == null) continue
        const ini = fin + DESDE_MIN, hasta = fin + HASTA_MIN
        // La ventana puede pasar de la medianoche: entonces mira también la madrugada del día siguiente.
        const tras = sucesos.filter((s) => (s.dia === r.day && s.min >= ini && s.min <= hasta) || (hasta > 1440 && s.dia === addDays(r.day, 1) && s.min + 1440 >= ini && s.min + 1440 <= hasta))
          .map((s) => `${hhmm(s.min)} ${s.que}`)
        const color = colorDe(th.conH.length)
        porColor[color].tomas++
        if (tras.length) { porColor[color].tomasCon++; seguidas.push({ dia: r.day, toma: t.nombre, color, conH: th.conH, tras }) }
      }
    }
    return { porColor, seguidas: seguidas.reverse() }
  }, [nutri, sint, nCfg, sCfg, hoy])

  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)} %` : '—')
  return (
    <Plegable id="eval-histamina" title="Histamina y disautonomía">
      <div className="seg sm" role="group" aria-label="Periodo">
        {PERIODOS.map(([n, l]) => <button type="button" key={n} className={dias === n ? 'on' : ''} aria-pressed={dias === n} onClick={() => setDias(n)}>{l}</button>)}
      </div>
      {!res ? <p className="muted small">Cargando…</p> : (
        <>
          <div className="table-wrap" style={{ marginTop: '.6rem' }}>
            <table className="table">
              <thead><tr><th>Semáforo</th><th>Días</th><th>Con episodio</th><th>Tomas</th><th>Con síntomas en 4 h</th></tr></thead>
              <tbody>
                {COLORES.map((c) => { const x = res.porColor[c]; return (
                  <tr key={c}>
                    <td><span className={'dot ' + c} />{NOMBRE_COLOR[c]}</td>
                    <td>{x.dias}</td>
                    <td>{x.conEp} <span className="muted small">({pct(x.conEp, x.dias)})</span></td>
                    <td>{x.tomas}</td>
                    <td>{x.tomasCon} <span className="muted small">({pct(x.tomasCon, x.tomas)})</span></td>
                  </tr>
                ) })}
              </tbody>
            </table>
          </div>
          <p className="muted small">Días: semáforo del día entero. Tomas: solo las que tienen hora; síntomas = episodios, «Siento taquicardia» y reacciones al comer de 30 minutos a 4 horas después de terminar. Con pocos episodios al mes hacen falta 2 o 3 meses para ver un patrón, y coincidir no demuestra que la histamina sea la causa.</p>
          <h3 style={{ marginTop: '.8rem' }}>Tomas seguidas de síntomas</h3>
          {res.seguidas.length === 0
            ? <p className="muted small">Ninguna en este periodo.</p>
            : <ul className="hist-seguidas">
              {res.seguidas.map((s, i) => (
                <li key={i} className="small">
                  <span className={'dot ' + s.color} /><strong>{fmtDate(s.dia)} · {s.toma}</strong>
                  {s.conH.length ? <> · con histamina: {s.conH.join(', ')}</> : <> · sin nada con histamina</>}
                  <div className="muted">Después: {s.tras.join(' · ')}</div>
                </li>
              ))}
            </ul>}
        </>
      )}
    </Plegable>
  )
}
