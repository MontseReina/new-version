import { useEffect, useState } from 'react'
import { addDays, todayStr } from '../../lib/dates'
import { listAllEntries, listDaily } from '../../store/repo'
import { resultadoTest, type SintDia } from '../sintomas/logica'
import type { Revision } from './logica'

type Datos = { kg: number | null; kgDia: string | null; pas: number | null; pad: number | null; nTa: number; dFc: number | null; nFc: number }
const media = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null)
const corto = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
const num = (n: number, dec = 1) => n.toLocaleString('es-ES', { maximumFractionDigits: dec })
const DIAS = 30

/** Última revisión y cifras que se leen de los registros (peso, tensión tumbada y test de pie). No se teclean aquí. */
export function Cabecera({ revision }: { revision?: Revision }) {
  const [d, setD] = useState<Datos | null>(null)
  const [fallo, setFallo] = useState(false)
  useEffect(() => {
    let vivo = true
    const hoy = todayStr()
    Promise.all([listAllEntries('peso'), listDaily<SintDia>('sintomas', addDays(hoy, -DIAS + 1), hoy)]).then(([pesos, dias]) => {
      if (!vivo) return
      const p = pesos.filter((x) => typeof x.value.kg === 'number').sort((a, b) => (b.day + String(b.value.hora ?? '')).localeCompare(a.day + String(a.value.hora ?? '')))[0]
      const tests = dias.map((x) => resultadoTest(x.value))
      const tas = tests.flatMap((t) => (t.basal?.pas != null && t.basal.pad != null ? [[t.basal.pas, t.basal.pad]] : []))
      const subidas = tests.flatMap((t) => (t.dFc != null ? [t.dFc] : []))
      setD({ kg: p ? (p.value.kg as number) : null, kgDia: p?.day ?? null, pas: media(tas.map((x) => x[0])), pad: media(tas.map((x) => x[1])), nTa: tas.length, dFc: media(subidas), nFc: subidas.length })
    }, () => { if (vivo) setFallo(true) })
    return () => { vivo = false }
  }, [])
  const alt = revision?.altura_m
  const imc = d?.kg && alt ? d.kg / (alt * alt) : null
  const Caja = ({ t, v, u, pie }: { t: string; v: string | null; u: string; pie: string }) => (
    <div><span className="muted small">{t}</span><span><strong>{v ?? '—'}</strong>{v && <span className="muted small"> {u}</span>}</span><span className="muted small">{v ? pie : 'Sin datos'}</span></div>
  )
  return (
    <section className="card accent est-cab" aria-label="Última revisión y cifras">
      {revision?.dia && <p><strong>Última revisión: {new Date(revision.dia + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}</strong>{revision.medico && <><br />{revision.medico}</>}</p>}
      {fallo ? <p className="small">No se han podido leer tus registros.</p> : !d ? <p className="small">Cargando…</p> : (
        <div className="est-cifras">
          <Caja t="Peso" v={d.kg != null ? num(d.kg) : null} u="kg" pie={d.kgDia ? corto(d.kgDia) : ''} />
          <Caja t="IMC" v={imc ? num(imc) : null} u="kg/m²" pie={alt ? `con ${alt.toLocaleString('es-ES', { minimumFractionDigits: 2 })} m` : ''} />
          <Caja t="Tensión tumbada" v={d.pas != null ? `${d.pas}/${d.pad}` : null} u="mmHg" pie={`media de ${d.nTa} ${d.nTa === 1 ? 'mañana' : 'mañanas'}`} />
          <Caja t="Pulso al levantarme" v={d.dFc != null ? `${d.dFc > 0 ? '+' : ''}${d.dFc}` : null} u="lpm" pie={`subida media, ${d.nFc} ${d.nFc === 1 ? 'mañana' : 'mañanas'}`} />
        </div>
      )}
      <p className="small">Salen de tus registros de los últimos {DIAS} días; el peso, de la última pesada.</p>
    </section>
  )
}
