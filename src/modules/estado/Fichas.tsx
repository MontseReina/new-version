import { useEffect, useRef, useState } from 'react'
import { Empty, Field, Plegable } from '../../components/ui'
import { todayStr } from '../../lib/dates'
import { Link } from 'react-router-dom'
import { useSettings } from '../../store/useSettings'
import { vigente, type Producto } from '../suplementos/logica'
import { EFECTOS, conEfecto, conEstado, estadosDe, nombreEfecto, nombreEstado, nuevoId, porGrupo, sinEmpezar, type EstadoCfg, type Ficha, type Lista } from './logica'

export const Etiqueta = ({ l, e }: { l: Lista; e?: string | null }) => (e ? <span className={'est est-' + e}>{nombreEstado(l, e)}</span> : null)
/** Mes y año en que se puso en marcha: «dic 2026». */
const mesAno = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('es-ES', { month: 'short', year: 'numeric' })
/** Recuadros propuestos en «Qué hago» (0.51.0). */
const RECUADROS_HAGO = ['Tratamientos pautados', 'Otras terapias']
/** «Qué vigilar» deja de enseñarse (0.51.0); sus fichas siguen guardadas. */
const oculto = (l: Lista, g: string) => l === 'pautas' && /^qu[eé] vigilar/i.test(g.trim())
/** Diagnósticos en una sola lista, por estado (0.66.0): confirmados y descartados, después sospecha y, al final, en estudio. */
const ORDEN_DX: [string, string][] = [['confirmado', 'Confirmados'], ['descartado', 'Descartados'], ['sospecha', 'Sospecha alta'], ['estudio', 'En estudio']]
const porEstadoDx = (xs: Ficha[]): [string, Ficha[]][] => [
  ...ORDEN_DX.map(([k, t]): [string, Ficha[]] => [t, xs.filter((f) => f.estado === k)]),
  ['Sin clasificar', xs.filter((f) => !ORDEN_DX.some(([k]) => k === f.estado))] as [string, Ficha[]],
].filter(([, fs]) => fs.length > 0)
const conAno = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })

/** Pestañas «Diagnósticos» y «Qué hago»: recuadros por grupo, con la etiqueta de cada ficha. Se toca una para cambiarla. */
export function Fichas({ l, cfg }: { l: Lista; cfg: EstadoCfg }) {
  const [, save] = useSettings<EstadoCfg>('estado')
  const [abierta, setAbierta] = useState<Ficha | null>(null)
  const [fallo, setFallo] = useState('')
  const lista = cfg[l] ?? []
  const dx = l === 'diagnosticos'
  const [suplCfg] = useSettings<{ productos?: Producto[] }>('suplementos')
  const hoy = todayStr()
  const supl = dx ? [] : (suplCfg?.productos ?? []).filter((x) => !!x.espera || vigente(x, hoy))
  const guardar = async (f: Ficha) => save({ [l]: lista.some((x) => x.id === f.id) ? lista.map((x) => (x.id === f.id ? f : x)) : [...lista, f] })

  if (abierta) {
    return <Editor l={l} inicial={abierta} grupos={[...new Set([...(dx ? [] : RECUADROS_HAGO), ...porGrupo(lista, '').map(([g]) => g).filter(Boolean)])]} onClose={() => setAbierta(null)} onSave={guardar}
      onDelete={lista.some((x) => x.id === abierta.id) ? () => save({ [l]: lista.filter((x) => x.id !== abierta.id) }) : undefined} />
  }
  return (
    <div>
      {fallo && <p className="error">No se ha podido guardar: {fallo}</p>}
      {dx && lista.length > 0 && (
        <div className="card">
          <div className="est-barra" aria-hidden="true">
            {estadosDe(l).map(([k]) => { const n = lista.filter((x) => x.estado === k).length; return n ? <i key={k} className={'est-' + k} style={{ flex: n }} /> : null })}
          </div>
          <div className="est-cuenta">
            {estadosDe(l).map(([k]) => { const n = lista.filter((x) => x.estado === k).length; return n ? <span key={k}><strong>{n}</strong><Etiqueta l={l} e={k} /></span> : null })}
          </div>
        </div>
      )}
      {lista.length === 0 && <div className="card"><Empty>{dx ? 'Aún no hay diagnósticos.' : 'Aún no hay nada apuntado.'}</Empty></div>}
      {(dx ? porEstadoDx(lista) : porGrupo(lista, 'Lo que hago').filter(([g]) => !oculto(l, g))).map(([g, xs]) => (
        <Plegable key={g} id={`est-${l}-` + g.toLowerCase().replace(/[^a-z0-9]+/g, '-')} title={`${g} (${xs.length + (!dx && g === RECUADROS_HAGO[0] ? supl.length : 0)})`} abierto>
          {xs.map((f) => (
            <div className="est-ficha dos" key={f.id}>
              <button type="button" onClick={() => setAbierta(f)} aria-label={`${f.nombre}${f.estado ? ', ' + nombreEstado(l, f.estado) : ''}. Tocar para cambiar o ver el historial`}>
                <strong>{f.nombre}</strong>
                {f.detalle && <span>{f.detalle}</span>}
                {dx ? <>
                  {f.nota && <span className="small"><b>Falta:</b> {f.nota}</span>}
                  {f.grupo && !/^otros m[eé]dicos$/i.test(f.grupo.trim()) && <span className="muted small">Lo solicita: {f.grupo}</span>}
                </> : f.nota && <span className="muted small">{f.nota}</span>}
              </button>
              <div className="est-lado">
                <Etiqueta l={l} e={f.estado} />
                {f.inicio && f.estado === 'marcha' && <span className="est-desde">desde {mesAno(f.inicio)}</span>}
                {!dx && f.estado === 'pautado' && <button type="button" className="btn sm secondary" onClick={() => { setFallo(''); guardar(conEstado(l, f, 'marcha', todayStr())).catch((e: Error) => setFallo(e.message)) }}>Lo empiezo hoy</button>}
              </div>
              {!dx && f.estado === 'marcha' && (
                <div className="seg est-efecto" role="group" aria-label={`¿Funciona? ${f.nombre}`}>
                  {EFECTOS.map(([k, t]) => <button type="button" key={k} className={f.efecto === k ? 'on ef-' + k : ''} aria-pressed={f.efecto === k} onClick={() => { setFallo(''); guardar(conEfecto(f, k, todayStr())).catch((e: Error) => setFallo(e.message)) }}>{t}</button>)}
                </div>
              )}
            </div>
          ))}
          {/* 0.66.0: la suplementación que toma, leída de Suplementos (no se copia): se cambia allí. */}
          {!dx && g === RECUADROS_HAGO[0] && supl.map((x) => (
            <div className="est-ficha dos" key={'supl-' + x.id}>
              <Link to="/suplementos"><strong>{x.nombre}</strong>{x.dosis && <span>{x.dosis}</span>}<span className="muted small">Suplementación{x.pautado_por ? ' · ' + x.pautado_por : ''}</span></Link>
              <div className="est-lado"><Etiqueta l="pautas" e={x.espera ? 'espera' : 'marcha'} />{!x.espera && x.inicio && <span className="est-desde">desde {mesAno(x.inicio)}</span>}</div>
            </div>
          ))}
          {cfg.pies?.[g] && <p className="muted small">{cfg.pies[g]}</p>}
        </Plegable>
      ))}
      {!dx && supl.length > 0 && !porGrupo(lista, 'Lo que hago').some(([g]) => g === RECUADROS_HAGO[0]) && (
        <Plegable id="est-pautas-suplementacion" title={`${RECUADROS_HAGO[0]} (${supl.length})`} abierto>
          {supl.map((x) => (
            <div className="est-ficha dos" key={'supl-' + x.id}>
              <Link to="/suplementos"><strong>{x.nombre}</strong>{x.dosis && <span>{x.dosis}</span>}<span className="muted small">Suplementación{x.pautado_por ? ' · ' + x.pautado_por : ''}</span></Link>
              <div className="est-lado"><Etiqueta l="pautas" e={x.espera ? 'espera' : 'marcha'} />{!x.espera && x.inicio && <span className="est-desde">desde {mesAno(x.inicio)}</span>}</div>
            </div>
          ))}
        </Plegable>
      )}
      <button type="button" className="btn secondary block" onClick={() => setAbierta({ id: nuevoId(), nombre: '', estado: dx ? 'estudio' : 'marcha' })}>{dx ? '+ Añadir diagnóstico' : '+ Añadir'}</button>
    </div>
  )
}

/** Dentro de Pendiente: lo que está en «Qué hago» sin empezar. Es la misma ficha, no una copia. */
export function PorIniciar({ cfg }: { cfg: EstadoCfg }) {
  const [, save] = useSettings<EstadoCfg>('estado')
  const [fallo, setFallo] = useState('')
  const pautas = cfg.pautas ?? []
  const xs = pautas.filter(sinEmpezar)
  const empezar = (f: Ficha) => { setFallo(''); save({ pautas: pautas.map((x) => (x.id === f.id ? conEstado('pautas', x, 'marcha', todayStr()) : x)) }).catch((e: Error) => setFallo(e.message)) }
  return (
    <>
      {fallo && <p className="error">No se ha podido guardar: {fallo}</p>}
      {xs.map((f) => (
        <div className="est-ficha dos" key={f.id}>
          <div><strong>{f.nombre}</strong>{f.detalle && <span className="small">{f.detalle}</span>}{f.nota && <span className="muted small">{f.nota}</span>}</div>
          <div className="est-lado"><Etiqueta l="pautas" e={f.estado} />{f.estado === 'pautado' && <button type="button" className="btn sm secondary" onClick={() => empezar(f)}>Lo empiezo hoy</button>}</div>
        </div>
      ))}
      <p className="muted small">{xs.length ? 'Se cambian en «Qué hago».' : 'Nada por empezar.'}</p>
    </>
  )
}

function Editor({ l, inicial, grupos, onClose, onSave, onDelete }: {
  l: Lista; inicial: Ficha; grupos: string[]; onClose: () => void; onSave: (f: Ficha) => Promise<void>; onDelete?: () => Promise<void>
}) {
  const [f, setF] = useState<Ficha>(inicial)
  const [estado, setEstado] = useState(inicial.estado ?? null)
  const [confirmar, setConfirmar] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [fallo, setFallo] = useState('')
  // La lista es larga: al abrir una ficha se sube hasta su título.
  const arriba = useRef<HTMLDivElement>(null)
  useEffect(() => { arriba.current?.scrollIntoView({ block: 'start' }) }, [])
  const set = (p: Partial<Ficha>) => setF((x) => ({ ...x, ...p }))
  const hacer = async (g: () => Promise<void>) => {
    setGuardando(true); setFallo('')
    try { await g(); onClose() } catch (e) { setFallo((e as Error).message); setGuardando(false) }
  }
  const final = (): Ficha => {
    const limpia = { ...f, nombre: f.nombre.trim() }
    if (!estado) return limpia
    return onDelete ? conEstado(l, limpia, estado, todayStr()) : conEstado(l, { ...limpia, estado: null }, estado, todayStr())
  }
  return (
    <div ref={arriba} className="est-cal">
      <div className="row between"><h2>{onDelete ? inicial.nombre : l === 'diagnosticos' ? 'Nuevo diagnóstico' : 'Nuevo'}</h2><button type="button" className="btn sm ghost" onClick={onClose}>Cancelar</button></div>
      <div className="card">
        <div className="field">
          <span>Estado</span>
          <div className="est-elegir">
            {estadosDe(l).map(([k, t]) => <button type="button" key={k} className={estado === k ? 'on' : ''} aria-pressed={estado === k} onClick={() => setEstado(k)}>{t}{inicial.estado === k && <span className="small">Ahora</span>}</button>)}
          </div>
        </div>
        <Field label="Nombre"><input type="text" value={f.nombre} onChange={(e) => set({ nombre: e.target.value })} /></Field>
        <Field label={l === 'diagnosticos' ? 'En qué se basa' : 'Dosis o cómo'}><textarea value={f.detalle ?? ''} onChange={(e) => set({ detalle: e.target.value || null })} /></Field>
        <Field label={l === 'diagnosticos' ? 'Qué falta' : 'Quién lo indica y notas'}><textarea value={f.nota ?? ''} onChange={(e) => set({ nota: e.target.value || null })} /></Field>
        {l === 'pautas' && <Field label="Desde qué día"><input type="date" value={f.inicio ?? ''} onChange={(e) => set({ inicio: e.target.value || null })} /></Field>}
        <Field label="Recuadro">
          <input type="text" list="est-grupos" value={f.grupo ?? ''} onChange={(e) => set({ grupo: e.target.value || null })} />
        </Field>
        <datalist id="est-grupos">{grupos.map((g) => <option key={g} value={g} />)}</datalist>
      </div>
      {fallo && <p className="error">No se ha podido guardar: {fallo}</p>}
      <div className="row">
        <button type="button" className="btn" disabled={!f.nombre.trim() || guardando} onClick={() => void hacer(() => onSave(final()))}>Guardar</button>
        {onDelete && !confirmar && <button type="button" className="btn danger" onClick={() => setConfirmar(true)}>Borrar</button>}
        {onDelete && confirmar && (
          <>
            <span className="muted small">¿Borrarlo con su historial?</span>
            <button type="button" className="btn danger sm" disabled={guardando} onClick={() => void hacer(onDelete)}>Sí, borrar</button>
            <button type="button" className="btn ghost sm" onClick={() => setConfirmar(false)}>No</button>
          </>
        )}
      </div>
      {!!inicial.historial?.length && (
        <section className="card" style={{ marginTop: '.8rem' }}>
          <h2 style={{ marginTop: 0 }}>Historial</h2>
          <dl className="ciclo-datos">
            {inicial.historial.map((c, i) => <div key={i}><dt>{conAno(c.dia)}</dt><dd>{c.efecto ? nombreEfecto(c.efecto) : nombreEstado(l, c.estado)}{c.quien && <span className="muted small"> · {c.quien}</span>}</dd></div>)}
          </dl>
        </section>
      )}
    </div>
  )
}
