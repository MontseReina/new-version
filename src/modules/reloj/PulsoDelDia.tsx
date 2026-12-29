import { useState } from 'react'
import { CONTEXTO_FC, type OuraDia } from '../oura/tipos'
import { horaMas } from '../oura/graficos'
import { CurvaDoble } from './CurvaDoble'
import { SubidaRato } from './SubidaRato'
import { SUBIDA_POTS, subidaDe } from './subida'
import type { RelojDia } from './tipos'
import { Ico } from '../../components/Icono'

const COLOR_RELOJ = 'var(--red)'
const COLOR_OURA = 'var(--green)'
const media = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null)
const nums = (xs?: (number | null)[]) => (xs ?? []).filter((v): v is number => v != null)

/**
 * Pulso del día en Disautonomía (encima de Constantes): una curva con dos líneas, la del reloj (roja) y la de Oura;
 * debajo, la curva de la variabilidad de la noche (de las 18:00 del día anterior a las 18:00), también reloj y Oura; y debajo una tabla con los mismos datos de cada uno, el reloj a la izquierda y Oura a la derecha.
 * Las tomas de tensión del reloj salen dentro de Constantes. Sin datos de ninguno, nada.
 */
/** Eje de la noche para la variabilidad: de las 18:00 del día anterior a las 18:00 de este día, cada 10 minutos (144 casillas). */
const VFC_INICIO = 18 * 60, VFC_PASO = 10, VFC_N = 144
const casilla = (hm: string, delDiaAnterior: boolean) => {
  const m = Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5))
  const t = delDiaAnterior ? m - VFC_INICIO : m + (24 * 60 - VFC_INICIO)
  const i = Math.round(t / VFC_PASO)
  return i >= 0 && i < VFC_N ? i : null
}
/** Variabilidad del reloj en el eje de la noche: la de la tarde-noche anterior (desde las 18:00) y la de este día hasta las 18:00. */
function vfcReloj(r: RelojDia | null, ayer: RelojDia | null): (number | null)[] {
  const v: (number | null)[] = Array(VFC_N).fill(null)
  for (const [h, ms] of ayer?.vfc ?? []) if (h >= '18:00') { const i = casilla(h, true); if (i != null) v[i] = ms }
  for (const [h, ms] of r?.vfc ?? []) if (h < '18:00') { const i = casilla(h, false); if (i != null) v[i] = ms }
  return v
}
/** Variabilidad de Oura (una cada 5 minutos desde que se acostó) en el mismo eje, media por casilla de 10 minutos. */
function vfcOura(o: OuraDia | null): (number | null)[] {
  const v: (number | null)[] = Array(VFC_N).fill(null)
  const serie = o?.noche?.vfc5, ini = o?.noche?.dormir
  if (!serie?.length || !ini) return v
  const m0 = Number(ini.slice(0, 2)) * 60 + Number(ini.slice(3, 5))
  const suma: number[] = Array(VFC_N).fill(0), n: number[] = Array(VFC_N).fill(0)
  serie.forEach((ms, k) => {
    if (ms == null) return
    const m = m0 + k * 5
    const t = m0 >= VFC_INICIO ? m - VFC_INICIO : m + (24 * 60 - VFC_INICIO)
    const i = Math.floor(t / VFC_PASO)
    if (i >= 0 && i < VFC_N) { suma[i] += ms; n[i]++ }
  })
  return suma.map((s, i) => (n[i] ? Math.round(s / n[i]) : null))
}

/** Curva de la variabilidad de la noche (de las 18:00 del día anterior a las 18:00), reloj y Oura. La usan el pulso del día
 *  y la hoja «VFC» de Disautonomía (desde la 0.37.0). Sin datos, nada. */
export function VfcNoche({ reloj: r, oura: o, relojAyer = null }: { reloj: RelojDia | null; oura: OuraDia | null; relojAyer?: RelojDia | null }) {
  const vR0 = vfcReloj(r, relojAyer), vO0 = vfcOura(o)
  const con = vR0.map((v, i) => (v != null || vO0[i] != null ? i : -1)).filter((i) => i >= 0)
  if (!con.length) return null
  const desde = Math.max(0, con[0] - 3), hasta = Math.min(VFC_N, con[con.length - 1] + 4)
  return <CurvaDoble titulo="Variabilidad (VFC) de la noche" unidad="ms" inicio={horaMas('18:00', desde * VFC_PASO)} paso={VFC_PASO} alto={110}
    series={[{ nombre: 'Reloj', valores: vR0.slice(desde, hasta), color: COLOR_RELOJ, unir: true, cerca: 3 }, { nombre: 'Oura', valores: vO0.slice(desde, hasta), color: COLOR_OURA }]} />
}

/** Pulso del día minuto a minuto (1440 casillas desde las 00:00). */
const DIA_MIN = 1440
/** Pulso a partir del cual una lectura se marca aparte en la curva (como los ratos de la tabla). */
const FC_ALTA = 100
/** Más de este hueco sin lecturas del reloj (minutos) corta la línea. */
const FC_HUECO_MIN = 60

/**
 * Cada medición de pulso del reloj en su minuto: la línea va por el valor de la lectura y, si en ese minuto
 * se llegó a 100 lpm o más, el máximo se marca con un círculo. Sin lecturas sueltas, la media de cada media hora.
 */
function fcRelojMinutos(r: RelojDia | null): { valores: (number | null)[]; picos: (number | null)[] } {
  const valores: (number | null)[] = Array(DIA_MIN).fill(null)
  const picos: (number | null)[] = Array(DIA_MIN).fill(null)
  const fp = r?.fc_puntos ?? []
  if (fp.length) {
    for (const [h, med, max] of fp) {
      const i = Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5))
      if (!(i >= 0 && i < DIA_MIN)) continue
      valores[i] = med
      if (max >= FC_ALTA) picos[i] = max
    }
  } else (r?.fc_dia ?? []).forEach((v, k) => { if (v != null && k * 30 < DIA_MIN) valores[k * 30] = v })
  return { valores, picos }
}
/** La curva de Oura (una media cada 30 minutos) en el mismo eje de minutos. */
function fcOuraMinutos(o: OuraDia | null): (number | null)[] {
  const v: (number | null)[] = Array(DIA_MIN).fill(null)
  ;(o?.fc_dia ?? []).forEach((x, k) => { if (x != null && k * 30 < DIA_MIN) v[k * 30] = x })
  return v
}

/** Clave de la observación de un rato: de dónde viene y su hora (así no se pierde si cambia el orden de la lista). */
export const claveRato = (de: 'Reloj' | 'Oura', hora: string) => `${de === 'Reloj' ? 'reloj' : 'oura'}|${hora}`

export function PulsoDelDia({ reloj: r, oura: o, relojAyer = null, obs, onObs, bloqueado = false }: {
  reloj: RelojDia | null; oura: OuraDia | null; relojAyer?: RelojDia | null
  /** Observaciones escritas de cada rato a 100 lpm o más (sin ellas, la lista no deja escribir). */
  obs?: { [clave: string]: string }
  onObs?: (clave: string, texto: string | null) => void
  bloqueado?: boolean
}) {
  const [foco, setFoco] = useState<{ casilla: number; vez: number } | null>(null)
  const [editando, setEditando] = useState<string | null>(null)
  const { valores: fcR, picos: picosR } = fcRelojMinutos(r)
  // Ratos a 100 lpm o más de los dos, por hora. Del reloj, un rato de 1 minuto es una lectura suelta.
  const ratos = [
    ...(r?.fc_altas ?? []).map((a) => ({ ...a, de: 'Reloj' as const, color: COLOR_RELOJ, contexto: undefined as string | undefined, subida: subidaDe(r, relojAyer, a.hora, a.fc) })),
    ...(o?.fc_altas ?? []).map((a) => ({ ...a, de: 'Oura' as const, color: COLOR_OURA, contexto: a.contexto ? CONTEXTO_FC[a.contexto] : undefined, subida: null })),
  ].sort((a, b) => a.hora.localeCompare(b.hora))
  const delReloj = ratos.filter((a) => a.de === 'Reloj')
  const comparados = delReloj.filter((a) => a.subida)
  const irA = (hm: string) => setFoco((f) => ({ casilla: Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5)), vez: (f?.vez ?? 0) + 1 }))
  const fcO = fcOuraMinutos(o)
  const vfcR = (r?.vfc ?? []).map((p) => p[1])
  const satR = (r?.spo2 ?? []).map((p) => p[1])
  const okO = nums(o?.fc_dia)
  const maxO = Math.max(...okO, ...(o?.fc_altas ?? []).map((a) => a.fc))
  const filas: { k: string; r: string | null; o: string | null; nota?: string }[] = [
    { k: 'Pulso en reposo', r: r?.fc?.reposo != null ? `${r.fc.reposo} lpm` : null, o: o?.noche?.fc_min != null ? `${o.noche.fc_min} lpm` : null, nota: 'Oura: el más bajo de la noche' },
    { k: 'Pulso mín · media · máx', r: r?.fc?.min != null ? `${r.fc.min} · ${r.fc.media} · ${r.fc.max}` : null, o: okO.length ? `${Math.min(...okO)} · ${media(okO)} · ${maxO}` : null },
    { k: 'Ratos a 100 lpm o más', r: r ? String(r.fc_altas?.length ?? 0) : null, o: o ? String(o.fc_altas?.length ?? 0) : null },
    { k: 'Variabilidad (VFC)', r: vfcR.length ? `${media(vfcR)} ms` : null, o: o?.noche?.vfc_media != null ? `${o.noche.vfc_media} ms` : null, nota: 'media de la noche' },
    { k: 'Saturación', r: satR.length ? `${media(satR)} % · mín ${Math.min(...satR)} %` : null, o: o?.spo2?.media != null ? `${Math.round(o.spo2.media)} %` : null },
    { k: 'Tensiones', r: r?.ta?.length ? `${r.ta.length} (en Constantes)` : null, o: null },
  ].filter((f) => f.r != null || f.o != null)
  const hayCurva = nums(fcR).length > 0 || okO.length > 0
  // Se recorta el eje a las horas con datos (con media hora de margen), para que la noche ocupe todo el ancho.
  const vR0 = vfcReloj(r, relojAyer), vO0 = vfcOura(o)
  const con = vR0.map((v, i) => (v != null || vO0[i] != null ? i : -1)).filter((i) => i >= 0)
  const desde = con.length ? Math.max(0, con[0] - 3) : 0
  const hasta = con.length ? Math.min(VFC_N, con[con.length - 1] + 4) : 0
  const vR = vR0.slice(desde, hasta), vO = vO0.slice(desde, hasta)
  const vfcIni = horaMas('18:00', desde * VFC_PASO)
  const hayVfc = con.length > 0
  if (!hayCurva && !hayVfc && !filas.length) return null
  return (
    <div className="card pulso-dia">
      <h3 style={{ margin: 0 }}><Ico n="corazon" /> Pulso del día <span className="tag">automático</span></h3>
      {hayCurva && <CurvaDoble titulo="Frecuencia cardíaca" unidad="lpm" inicio="00:00" paso={1} alto={110}
        ventanas={[{ etiqueta: '3 h', casillas: 180 }, { etiqueta: '6 h', casillas: 360 }, { etiqueta: 'Día', casillas: DIA_MIN }]} foco={foco}
        series={[
          { nombre: 'Reloj', valores: fcR, picos: picosR, color: COLOR_RELOJ, unir: true, hueco: FC_HUECO_MIN, cerca: 20 },
          { nombre: 'Oura', valores: fcO, color: COLOR_OURA, unir: true, hueco: 30, puntos: false, cerca: 15 },
        ]} />}
      {(r?.fc_puntos?.length ?? 0) > 0 && <p className="muted small" style={{ margin: '.1rem 0 0' }}>Cada punto rojo es una medición del reloj{picosR.some((p) => p != null) ? `; los círculos, lecturas a ${FC_ALTA} lpm o más` : ''}.</p>}
      {hayVfc && <CurvaDoble titulo="Variabilidad (VFC) de la noche" unidad="ms" inicio={vfcIni} paso={VFC_PASO} alto={84}
        series={[{ nombre: 'Reloj', valores: vR, color: COLOR_RELOJ, unir: true, cerca: 3 }, { nombre: 'Oura', valores: vO, color: COLOR_OURA }]} />}
      {filas.length > 0 && (
        <table className="pulso-tabla small">
          <thead><tr><th /><th style={{ color: COLOR_RELOJ }}>Reloj</th><th style={{ color: COLOR_OURA }}>Oura</th></tr></thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.k}>
                <th scope="row">{f.k}{f.nota && <span className="muted"> · {f.nota}</span>}</th>
                <td>{f.r ?? '—'}</td>
                <td>{f.o ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {ratos.length > 0 && (
        <div className="pulso-ratos">
          <strong className="small">Ratos a {FC_ALTA} lpm o más</strong>
          {comparados.length > 0 && (
            <p className="small" style={{ margin: '.25rem 0 0' }}>
              Del reloj, <b>{comparados.filter((a) => a.subida!.mantenida).length} de {comparados.length}</b> con subida de {SUBIDA_POTS} o más que se mantiene.
            </p>
          )}
          <ul>
            {ratos.map((a, k) => {
              const c = claveRato(a.de, a.hora)
              const nota = obs?.[c] ?? ''
              const ed = editando === c
              return (
                <li key={a.de + a.hora + k}>
                  <div className="pulso-rato-fila">
                    <button type="button" className="pulso-rato" onClick={() => irA(a.hora)} title="Ver en la curva">
                      <span className="pulso-ratos-hora">{a.hora}</span>
                      <span style={{ color: a.color }}>{a.de}</span>
                      <b>{a.fc} lpm</b>
                      <span className="muted">{a.de === 'Reloj' && a.min <= 1 ? 'lectura suelta' : `${a.min} min`}{a.contexto ? ` · ${a.contexto}` : ''}</span>
                    </button>
                    {onObs && (
                      <button type="button" className={'pulso-rato-nota' + (nota ? ' con' : '')} aria-expanded={ed} disabled={bloqueado}
                        aria-label={`${nota ? 'Ver o cambiar la observación' : 'Añadir observación'} del rato de las ${a.hora}`}
                        onClick={() => setEditando(ed ? null : c)}>
                        {nota ? <Ico n="nota" /> : <><Ico n="nota" /> Nota</>}
                      </button>
                    )}
                  </div>
                  {a.de === 'Reloj' && <SubidaRato s={a.subida} pico={a.fc} />}
                  {nota && !ed && <p className="pulso-rato-texto small">{nota}</p>}
                  {ed && onObs && (
                    <div className="pulso-rato-form">
                      <textarea rows={2} autoFocus disabled={bloqueado} aria-label={`Observación del rato de las ${a.hora}`}
                        placeholder="Qué estaba haciendo, postura, si había comido, cómo me sentía…"
                        value={nota} onChange={(e) => onObs(c, e.target.value || null)} />
                      <button type="button" className="linkbtn small" onClick={() => setEditando(null)}>Listo ▴</button>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          <p className="muted small" style={{ margin: '.15rem 0 0' }}>Toca un rato para verlo en la curva{onObs ? ' y «Nota» para apuntar qué pasaba' : ''}.</p>
          {delReloj.length > 0 && (
            <details className="small subida-ayuda">
              <summary>Cómo leer la diferencia</summary>
              <p>«Antes» es la mediana del pulso del reloj de 15 a 2 minutos antes de llegar a {FC_ALTA} (hasta 30 si faltan lecturas).</p>
              <p>El reloj no sabe si estabas sentada o de pie: si no fue así, apúntalo en la nota.</p>
              <p>Criterio de POTS en adultos (consensos HRS 2015 y NIH 2019): subida de {SUBIDA_POTS} lpm o más, mantenida, en los 10 minutos tras ponerse de pie, sin hipotensión ortostática y con síntomas desde hace 6 meses o más. Se mide partiendo de tumbada y quieta de pie; desde sentada la subida puede salir menor. Esta lista orienta; lo que vale para tu médico es el test de pie de la hoja POTS.</p>
            </details>
          )}
        </div>
      )}
      {(vfcR.length > 0 || o?.noche?.vfc_media != null || hayVfc) && <p className="muted small" style={{ margin: '.3rem 0 0' }}>La variabilidad del reloj y la de Oura se calculan de forma distinta: compáralas por si suben o bajan a la vez, no por la cifra.</p>}
    </div>
  )
}
