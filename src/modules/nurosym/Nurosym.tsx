import { useEffect, useState } from 'react'
import { Plegable, Stepper } from '../../components/ui'
import { addDays, fmtDate, nowHM, todayStr } from '../../lib/dates'
import { listDaily, type Daily } from '../../store/repo'
import { useDaily } from '../../store/useDaily'
import { CAUSAS, DESCARGAS, PARAR, resumenSesion, SENTIDO, type NurosymDia, type SesionNurosym } from './logica'
import { Ico } from '../../components/Icono'

const MINUTOS = [5, 10, 15, 20, 30]

/** Chips que se marcan y desmarcan; se pueden elegir varios. */
function Varios({ op, v, onChange, label }: { op: { id: string; t: string }[]; v?: string[] | null; onChange: (v: string[]) => void; label: string }) {
  const on = v ?? []
  return (
    <div className="chips" role="group" aria-label={label}>
      {op.map((o) => (
        <button key={o.id} type="button" className={'chip' + (on.includes(o.id) ? ' on' : '')} aria-pressed={on.includes(o.id)}
          onClick={() => onChange(on.includes(o.id) ? on.filter((x) => x !== o.id) : [...on, o.id])}>{o.t}</button>
      ))}
    </div>
  )
}

/** Nurosym (desde la 0.48.0): cada sesión con su duración, su intensidad, cómo se notó la descarga y lo que sentí. Va arriba del todo de Oura Ring. */
export function Nurosym({ date }: { date: string }) {
  const { value: d, set, state, rev, retry } = useDaily<NurosymDia>('nurosym', date)
  const lista = d.sesiones ?? []
  const [quitando, setQuitando] = useState<number | null>(null)
  const [dias, setDias] = useState<Daily<NurosymDia>[]>([])
  useEffect(() => { setQuitando(null) }, [date])
  useEffect(() => {
    let alive = true
    listDaily<NurosymDia>('nurosym', addDays(date, -180), date).then((r) => alive && setDias(r), () => {})
    return () => { alive = false }
  }, [date, rev])

  const poner = (i: number, p: SesionNurosym) => set((a) => ({ sesiones: (a.sesiones ?? []).map((x, k) => (k === i ? { ...x, ...p } : x)) }))
  const nueva = () => set((a) => ({ sesiones: [...(a.sesiones ?? []), { hora: date === todayStr() ? nowHM() : null }] }))
  // Última sesión con minutos o intensidad (hasta seis meses atrás), para saber de dónde partir. Las de este día que
  // aún se están rellenando no cuentan. Solo se enseña: la app no propone intensidad ni rellena la sesión nueva.
  const ultima = dias.flatMap((x) => (x.value.sesiones ?? []).filter((s) => (s.min != null || s.intensidad != null) && (x.day !== date || s.guardado)).map((s) => ({ day: x.day, s }))).pop()
  const desde = addDays(date, -29)
  const hechas = dias.filter((x) => x.day >= desde && x.value.sesiones?.length).reverse()
  const total = hechas.reduce((n, x) => n + x.value.sesiones!.reduce((m, s) => m + (s.min ?? 0), 0), 0)
  const nSes = hechas.reduce((n, x) => n + x.value.sesiones!.length, 0)

  return (
    <div className="card sint-grupo">
      <div className="row between">
        <h3><Ico n="rayo" /> Nurosym</h3>
        <span className="muted small">{state === 'cargando' ? 'Cargando…' : state === 'guardando' ? 'Guardando…' : state === 'error' ? 'Sin guardar' : lista.length ? 'Guardado' : ''}</span>
      </div>
      {state === 'error' && <div className="notice small">No se ha podido guardar. Revisa la conexión. <button type="button" className="btn sm secondary" onClick={() => void retry()}>Reintentar</button></div>}
      {ultima && (
        <div className="nuro-ultima" aria-label="Última sesión">
          <p className="small muted nuro-ultima-t">Última sesión · {ultima.day === date ? 'hoy' : fmtDate(ultima.day)}{ultima.s.hora ? `, ${ultima.s.hora}` : ''}</p>
          <div className="nuro-ultima-cifras">
            <div><strong>{ultima.s.min ?? '—'}</strong><span className="small muted">min</span></div>
            <div><strong>{ultima.s.intensidad ?? '—'}</strong><span className="small muted">intensidad</span></div>
          </div>
          {ultima.s.descarga && <p className="small nuro-ultima-d">{DESCARGAS.find((o) => o.id === ultima.s.descarga)?.id === 'no' ? 'Descarga sin notar' : `Descarga ${DESCARGAS.find((o) => o.id === ultima.s.descarga)?.t.toLowerCase()}`}</p>}
        </div>
      )}
      <fieldset className="sint" disabled={state === 'cargando'}>
        {lista.length === 0 && <p className="muted small" style={{ marginTop: 0 }}>Sin sesiones este día.</p>}
        {lista.map((s, i) => s.guardado ? (
          <div className="depo epi-plegado" key={i}>
            <div className="row between">
              <span className="small anot-resumen"><strong><Ico n="hora" /> {s.hora || 'Sin hora'}</strong> · {resumenSesion(s)}</span>
              <button type="button" className="linkbtn" aria-expanded={false} aria-label={`Desplegar la sesión ${i + 1}`} onClick={() => poner(i, { guardado: null })}>Desplegar ▾</button>
            </div>
            {s.que && <p className="small nuro-que">{s.que}</p>}
          </div>
        ) : (
          <div className="depo" key={i}>
            <div className="row between">
              <label className="row small" style={{ gap: '.4rem' }}>
                <span className="muted"><Ico n="hora" /> Hora</span>
                <input type="time" aria-label={`Hora de la sesión ${i + 1}`} style={{ width: '7.5rem' }} value={s.hora ?? ''} onChange={(e) => poner(i, { hora: e.target.value || null })} />
              </label>
              {quitando === i ? (
                <span className="row small" style={{ gap: '.5rem' }}>
                  <span>¿Quitar?</span>
                  <button type="button" className="linkbtn" onClick={() => { set((a) => ({ sesiones: (a.sesiones ?? []).filter((_, k) => k !== i) })); setQuitando(null) }}>Sí, quitar</button>
                  <button type="button" className="linkbtn" onClick={() => setQuitando(null)}>No</button>
                </span>
              ) : <button type="button" className="linkbtn" onClick={() => setQuitando(i)}>Quitar</button>}
            </div>

            <h4 className="nuro-h">Minutos</h4>
            <div className="chips nuro-linea">
              {MINUTOS.map((m) => <button key={m} type="button" className={'chip' + (s.min === m ? ' on' : '')} aria-pressed={s.min === m} onClick={() => poner(i, { min: s.min === m ? null : m })}>{m}</button>)}
              <Stepper value={s.min} max={60} onChange={(v) => poner(i, { min: v })} />
            </div>

            <h4 className="nuro-h">Intensidad</h4>
            <Stepper value={s.intensidad} onChange={(v) => poner(i, { intensidad: v })} />

            <h4 className="nuro-h">Cómo noté la descarga</h4>
            <div className="seg" role="group" aria-label="Cómo noté la descarga">
              {DESCARGAS.map((o) => <button key={o.id} type="button" className={s.descarga === o.id ? 'on' : ''} aria-pressed={s.descarga === o.id} onClick={() => poner(i, { descarga: s.descarga === o.id ? null : o.id })}>{o.t}</button>)}
            </div>

            <h4 className="nuro-h">Qué he sentido</h4>
            <Varios op={SENTIDO} v={s.sentido} label="Qué he sentido" onChange={(v) => poner(i, { sentido: v })} />
            {PARAR.some((x) => s.sentido?.includes(x)) && <p className="notice small nuro-aviso">Con mareo o dolor en el pecho, el manual de Nurosym indica parar la sesión. Consúltalo con tu médico antes de seguir.</p>}
            <textarea rows={3} aria-label="Qué he sentido, con mis palabras" placeholder="Con mis palabras: qué noté, durante o después, y cuánto duró" className="nuro-texto"
              value={s.que ?? ''} onChange={(e) => poner(i, { que: e.target.value || null })} />

            <h4 className="nuro-h">Puede tener que ver con…</h4>
            <Varios op={CAUSAS} v={s.causa} label="Puede tener que ver con" onChange={(v) => poner(i, { causa: v })} />

            <div className="row epi-guardar"><button type="button" className="btn sm" onClick={() => poner(i, { guardado: true })}>Guardar</button></div>
          </div>
        ))}
        <button type="button" className="btn sm secondary" onClick={nueva}>+ Añadir sesión</button>
      </fieldset>
      {hechas.length > 0 && (
        <div className="nuro-historial">
          <Plegable id="nurosym-sesiones" title={`Últimos 30 días · ${nSes} ${nSes === 1 ? 'sesión' : 'sesiones'} · ${total} min`}>
            <ul className="ej-lista">
              {hechas.flatMap((x) => x.value.sesiones!.map((s, i) => <li key={x.day + i} className="small"><strong>{fmtDate(x.day)}{s.hora ? `, ${s.hora}` : ''}</strong> · {resumenSesion(s)}</li>))}
            </ul>
          </Plegable>
        </div>
      )}
    </div>
  )
}
