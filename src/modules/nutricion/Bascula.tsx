import { useRef, useState, type ReactNode } from 'react'
import { LUZ, PASILLOS, RACIONES, TECLAS, racionDe, racionTxt, type AlimDia, type ClaseB, type Tecla } from './bascula'
import { coincide } from './dictado'
import { Emo } from './Dibujos'
import { Semaforo } from './Histamina'
import { normH, type TomaH } from './histamina'
import type { TomaDef, TomaDia } from './logica'
import { Ico } from '../../components/Icono'

const CORTO: { [id: string]: string } = { media_manana: 'M. mañana', snack: 'M. tarde' }
const TXT: { [k in ClaseB]: string } = { muy: 'muy baja', baja: 'ámbar', gris: 'zona gris', no: 'alta' }

/** Las tomas del día: lo comido en dibujos y, a la derecha, el semáforo de cada una. Tocar una la elige para apuntar en ella. */
export function Tomas({ defs, dia, hist, activa, elegir, poner, children }: {
  defs: TomaDef[]; dia: { [id: string]: TomaDia } | undefined; hist: { [id: string]: TomaH }; activa: string
  elegir: (id: string) => void; poner: (t: TomaDef, p: TomaDia) => void; children: ReactNode
}) {
  const [sel, setSel] = useState<{ toma: string; id: string } | null>(null)
  return (
    <div className="card tomas-dia">
      {/* 0.64.0: un círculo por toma. Con ✓ si ya tiene algo anotado; el punto es el color de histamina de esa toma. Debajo se abre la elegida. */}
      <div className="nl-tomas" role="tablist" aria-label="Comidas del día">
        {defs.map((t) => {
          const x = dia?.[t.id], h = hist[t.id], on = activa === t.id
          const hecha = !!(x?.alim?.length || x?.otro?.trim() || x?.estado)
          const color = h?.hay && (h.bascula || h.alimentos.length || h.marcas.length) ? h.color : null
          return (
            <button type="button" role="tab" key={t.id} aria-selected={on} className={(on ? 'on' : '') + (hecha ? ' hecha' : '')} aria-label={`${t.nombre}: ${hecha ? 'anotada' : 'sin anotar'}${color ? `, histamina en ${color}` : ''}`} onClick={() => { elegir(t.id); setSel(null) }}>
              <i>{hecha ? '✓' : '+'}{color && <b className={color} />}</i>
              <span>{CORTO[t.id] ?? t.nombre}</span>
            </button>
          )
        })}
      </div>
      {defs.filter((t) => t.id === activa).map((t) => {
        const x = dia?.[t.id], alim = x?.alim ?? [], h = hist[t.id], on = activa === t.id
        const s = sel?.toma === t.id ? alim.find((a) => a.id === sel.id) : undefined
        const k = s && TECLAS.get(s.id)
        const cambia = (r: number) => poner(t, { alim: alim.map((a) => (a.id === s!.id ? { id: a.id, r } : a)) })
        const antes = x?.estado && x.estado !== 'no' && !alim.length && !x.otro?.trim() ? x.nombres : undefined
        const hora = x?.ini ?? x?.fin
        return (
          <div key={t.id} className={'toma-dia' + (on ? ' on' : '')}>
            <div className="toma-dia-fila">
              <div className="toma-dia-izq">
                <button type="button" className="toma-dia-nombre" aria-pressed={on} onClick={() => { elegir(t.id); setSel(null) }}>
                  <strong>{t.nombre}</strong>
                  <span className="muted small">{hora ?? (on ? 'apuntando aquí' : '')}</span>
                </button>
                <div className="dibujos">
                  {alim.map((a) => {
                    const q = TECLAS.get(a.id)
                    return q && (
                      <button type="button" key={a.id} className={'dibujo ' + LUZ[q.clase] + (s?.id === a.id ? ' sel' : '')} title={q.nombre} aria-label={`${q.nombre}, ${racionTxt(a.r)} en ${t.nombre}. Toca para cambiar la ración o quitarlo`}
                        onClick={() => { elegir(t.id); setSel(s?.id === a.id ? null : { toma: t.id, id: a.id }) }}>
                        <Emo t={q} />{(a.r ?? 1) !== 1 && <b>{racionTxt(a.r)}</b>}
                      </button>
                    )
                  })}
                  {x?.otro?.trim() && <span className="dibujo-texto small"><Ico n="nota" /> {x.otro.trim()}</span>}
                  {antes && <span className="muted small">{antes.join(' · ')}</span>}
                  {x?.estado === 'no' && <span className="muted small">No tomé nada</span>}
                  {!alim.length && !x?.otro?.trim() && !antes && x?.estado !== 'no' && <button type="button" className="linkbtn small" onClick={() => elegir(t.id)}>{on ? 'Dilo o tócalo abajo' : '+ Apuntar'}</button>}
                </div>
              </div>
              <Semaforo color={h?.hay && (h.bascula || h.alimentos.length || h.marcas.length) ? h.color : null} de={t.nombre} />
            </div>
            {s && k && (
              <div className="racion">
                <div className="small"><strong>{k.nombre}</strong>{racionDe(k) && <span className="muted"> · 1 ración = {racionDe(k)}</span>}</div>
                <div className="row">
                  <div className="seg sm" role="group" aria-label={`Raciones de ${k.nombre}`}>
                    {RACIONES.map(([n, l]) => <button type="button" key={n} className={(s.r ?? 1) === n ? 'on' : ''} aria-pressed={(s.r ?? 1) === n} onClick={() => cambia(n)}>{l}</button>)}
                  </div>
                  <button type="button" className="btn sm danger" onClick={() => { poner(t, { alim: alim.filter((a) => a.id !== s.id) }); setSel(null) }}>Quitar</button>
                </div>
              </div>
            )}
            {on && children}
          </div>
        )
      })}
    </div>
  )
}

/** El teclado: un toque apunta el alimento en la toma elegida; otro toque lo quita. */
export function Bascula({ defs, toma, alim, elegir, tocar }: {
  defs: TomaDef[]; toma: TomaDef; alim: AlimDia[]; elegir: (id: string) => void; tocar: (k: Tecla) => void
}) {
  const [ult, setUlt] = useState<{ k: Tecla; puesto: boolean } | null>(null)
  const [q, setQ] = useState('')
  const caja = useRef<HTMLDivElement>(null)
  const puestos = new Set(alim.map((a) => a.id))
  const busca = normH(q)
  const pasillos = PASILLOS.map((p) => ({ ...p, teclas: busca ? p.teclas.filter((t) => coincide(t, busca)) : p.teclas })).filter((p) => p.teclas.length)
  const pulsa = (k: Tecla) => { setUlt({ k, puesto: !puestos.has(k.id) }); tocar(k) }
  const ir = (id: string) => {
    setQ('')
    requestAnimationFrame(() => caja.current?.querySelector(`[data-pasillo="${id}"]`)?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }))
  }
  return (
    <section className="bascula" ref={caja} aria-label="Báscula de la histamina">
      <div className="bascula-cabeza">
        <div className="bascula-tomas" role="group" aria-label="Apuntar en">
          {defs.map((t) => <button type="button" key={t.id} className={t.id === toma.id ? 'on' : ''} aria-pressed={t.id === toma.id} onClick={() => { elegir(t.id); setUlt(null) }}>{CORTO[t.id] ?? t.nombre}</button>)}
        </div>
        <div className="bascula-lcd" aria-live="polite">
          {ult ? <><span>{ult.puesto ? '+ ' : '− '}{ult.k.nombre}</span><span>{ult.puesto ? TXT[ult.k.clase] : 'quitado'}</span></> : <><span>{toma.nombre}: pulsa un alimento</span><span>{alim.length || ''}</span></>}
        </div>
        <div className="bascula-pasillos" role="group" aria-label="Ir a">
          {PASILLOS.map((p) => <button type="button" key={p.id} onClick={() => ir(p.id)}><span aria-hidden="true">{p.ico}</span> {p.nombre.split(/,| y /)[0]}</button>)}
        </div>
      </div>
      <input type="text" className="bascula-busca" aria-label="Buscar un alimento" placeholder="Buscar un alimento" value={q} onChange={(e) => setQ(e.target.value)} />
      {pasillos.map((p) => (
        <div key={p.id} className={'pasillo' + (p.id === 'altos' ? ' altos' : '')} data-pasillo={p.id}>
          <h3>{p.nombre}</h3>
          {p.nota && !busca && <p className="muted small">{p.nota}</p>}
          <div className="teclas">
            {p.teclas.map((t) => {
              const on = puestos.has(t.id)
              return (
                <button type="button" key={t.id} className={'tecla ' + LUZ[t.clase] + (on ? ' on' : '')} aria-pressed={on} aria-label={`${t.nombre}, ${TXT[t.clase]}`} onClick={() => pulsa(t)}>
                  <span className="tecla-n">{on ? '✓' : t.n != null ? String(t.n).padStart(2, '0') : ''}</span>
                  <span className="tecla-emo"><Emo t={t} /></span>
                  <span className="tecla-nombre">{t.nombre}</span>
                  {t.med && <span className="tecla-med">{t.med}</span>}
                  {t.obs && <span className="tecla-obs">{t.obs}</span>}
                </button>
              )
            })}
          </div>
        </div>
      ))}
      {!pasillos.length && <p className="muted small">No está en la báscula. Escríbelo arriba, en «Algo que no está en la báscula» de {toma.nombre.toLowerCase()}.</p>}
    </section>
  )
}
