import { useState, type ReactNode } from 'react'
import { Empty, Field, Plegable } from '../../components/ui'
import { fmtDate, fmtDateTime, todayStr } from '../../lib/dates'
import { modules } from '..'
import { porGrupo } from '../estado/logica'
import { atrasado, borrarPendiente, guardarPendiente, hechos, marcar, porHacer, usePendientes, type Pendiente, type Prioridad } from './store'

const PRIORIDADES: [Prioridad, string][] = [['normal', 'Normal'], ['importante', 'Importante'], ['urgente', 'Urgente']]

export function Etiquetas({ p, hoy }: { p: Pendiente; hoy: string }) {
  return (
    <>
      {p.prioridad === 'urgente' && <span className="tag rojo">urgente</span>}
      {p.prioridad === 'importante' && <span className="tag ambar">importante</span>}
      {atrasado(p, hoy) && <span className="tag rojo">atrasado</span>}
    </>
  )
}

const OTROS = 'Otros pendientes'
/** «Otros pendientes» va siempre el último, justo antes de «Añadir pendiente». */
const otrosAlFinal = <T,>(gs: [string, T[]][]) => [...gs.filter(([g]) => g !== OTROS), ...gs.filter(([g]) => g === OTROS)]

const SITUACIONES = ['Según evolución', 'En espera', 'Pospuesta']

/** Lista de pendientes dentro de Mi estado: primero lo de hoy y lo atrasado, después por grupos. */
export function ListaPendientes({ orden, extra }: { orden?: string[]; extra?: { grupo: string; contenido: ReactNode; n?: number } }) {
  const { lista, error } = usePendientes()
  const [editando, setEditando] = useState<Pendiente | null>(null)
  const [verHechos, setVerHechos] = useState(false)
  const [fallo, setFallo] = useState('')
  const hoy = todayStr()
  const nuevo = () => setEditando({ titulo: '', prioridad: 'normal', dia: hoy, estado: 'pendiente' })

  if (editando) return <Formulario inicial={editando} grupos={[...new Set([...(orden ?? []), ...(lista ?? []).flatMap((p) => (p.grupo ? [p.grupo] : []))])]} onClose={() => setEditando(null)} />

  const todos = porHacer(lista ?? [])
  const realizados = hechos(lista ?? [])
  const toca = (p: Pendiente) => atrasado(p, hoy) || (!p.sin_fecha && p.dia <= hoy) || (!!p.limite && p.limite <= hoy)
  const conExtra = extra && !(orden ?? []).includes(extra.grupo) ? [...(orden ?? []), extra.grupo] : orden
  const grupos = [...(todos.some(toca) ? [['Para hoy', todos.filter(toca)] as [string, Pendiente[]]] : []), ...otrosAlFinal(porGrupo(todos.filter((p) => !toca(p)), OTROS, conExtra, extra ? [extra.grupo] : []))]
  const cambiar = (p: Pendiente, v: boolean) => { setFallo(''); marcar(p, v).catch((e: Error) => setFallo(e.message)) }
  const meta = (p: Pendiente) => [p.situacion, !p.sin_fecha && (p.dia === hoy ? 'Para hoy' : 'Para el ' + fecha(p.dia)), p.limite && 'límite ' + fecha(p.limite), p.area].filter(Boolean).join(' · ')

  const filas = (ps: Pendiente[]) => ps.map((p) => (
    <div className="pendiente" key={p.id}>
      <input type="checkbox" checked={false} aria-label={'Marcar como hecho: ' + p.titulo} onChange={() => cambiar(p, true)} />
      <button type="button" className="cuerpo" onClick={() => setEditando(p)}>
        <span><Etiquetas p={p} hoy={hoy} />{p.titulo}</span>
        {meta(p) && <span className="meta">{meta(p)}</span>}
        {p.pide && <span className="small">Lo pide: {p.pide}</span>}
        {p.para && <span className="small">Para: {p.para}</span>}
        {p.notas && <span className="small muted">{p.notas}</span>}
      </button>
    </div>
  ))
  // 0.63.0: todo lo pendiente en un solo recuadro plegable; cada grupo, en su bloque de color, y «Añadir pendiente» al final.
  const total = grupos.reduce((n, [g, ps]) => n + ps.length + (g === extra?.grupo ? extra.n ?? 0 : 0), 0)
  return (
    <Plegable id="est-pendiente" title={`Qué me queda pendiente (${total})`} abierto>
      {(error || fallo) && <p className="error">No se ha podido {error ? 'cargar' : 'guardar'}: {error || fallo}</p>}
      {!lista && !error && <p className="muted">Cargando…</p>}
      {lista && total === 0 && <Empty>Nada pendiente.</Empty>}
      {grupos.map(([g, ps]) => {
        const n = ps.length + (g === extra?.grupo ? extra.n ?? 0 : 0)
        return (
          <section key={g} className={'est-grupo' + (g === 'Para hoy' ? ' hoy' : '')} aria-label={g}>
            <h3>{g} <span className="est-n">{n}</span></h3>
            {g === extra?.grupo && extra.contenido}
            {filas(ps)}
          </section>
        )
      })}
      <button type="button" className="btn secondary block" onClick={nuevo}>+ Añadir pendiente</button>
      {realizados.length > 0 && (
        <p style={{ marginTop: '.8rem' }}>
          <button type="button" className="btn sm ghost" onClick={() => setVerHechos(!verHechos)}>{verHechos ? 'Ocultar realizados' : `Ver realizados (${realizados.length})`}</button>
        </p>
      )}
      {verHechos && realizados.map((p) => (
        <div className="pendiente hecho" key={p.id}>
          <input type="checkbox" checked aria-label={'Volver a pendiente: ' + p.titulo} onChange={() => cambiar(p, false)} />
          <button type="button" className="cuerpo" onClick={() => setEditando(p)}>
            <span>{p.titulo}</span>
            <span className="meta">Hecho el {fmtDateTime(p.hecho_el)}</span>
          </button>
        </div>
      ))}
    </Plegable>
  )
}
/** Con el año solo si no es el actual. */
const fecha = (d: string) => fmtDate(d) + (d.slice(0, 4) === todayStr().slice(0, 4) ? '' : ' de ' + d.slice(0, 4))

function Formulario({ inicial, grupos, onClose }: { inicial: Pendiente; grupos: string[]; onClose: () => void }) {
  const [p, setP] = useState<Pendiente>(inicial)
  const [guardando, setGuardando] = useState(false)
  const [confirmar, setConfirmar] = useState(false)
  const [fallo, setFallo] = useState('')
  const set = <K extends keyof Pendiente>(k: K, v: Pendiente[K]) => setP((x) => ({ ...x, [k]: v }))
  // Las áreas de antes que ya no están en la lista (Diagnósticos, Calendario…) se conservan si el pendiente las tenía.
  const areas = [...new Set([...modules.map((m) => m.name), 'Analíticas', 'Microbiota', 'Preguntas', 'Evaluaciones', ...(inicial.area ? [inicial.area] : [])])]
  const hacer = async (f: () => Promise<void>) => {
    setGuardando(true); setFallo('')
    try { await f(); onClose() } catch (e) { setFallo((e as Error).message); setGuardando(false) }
  }
  return (
    <div>
      <div className="row between">
        <h2>{p.id ? 'Pendiente' : 'Nuevo pendiente'}</h2>
        <button className="btn sm ghost" onClick={onClose}>Cancelar</button>
      </div>
      <div className="card">
        <Field label="Qué hay que hacer"><input type="text" autoFocus value={p.titulo} onChange={(e) => set('titulo', e.target.value)} /></Field>
        <div className="field">
          <span>Prioridad</span>
          <div className="seg">
            {PRIORIDADES.map(([v, l]) => <button key={v} type="button" className={p.prioridad === v ? 'on' : ''} aria-pressed={p.prioridad === v} onClick={() => set('prioridad', v)}>{l}</button>)}
          </div>
        </div>
        <div className="grid2">
          <Field label="Día en que se hace" hint="Ese día sale arriba, en «Para hoy».">
            <input type="date" value={p.dia} disabled={!!p.sin_fecha} onChange={(e) => set('dia', e.target.value || todayStr())} />
          </Field>
          <Field label="Fecha límite" hint="Último día para hacerla (opcional).">
            <input type="date" value={p.limite ?? ''} onChange={(e) => set('limite', e.target.value || null)} />
          </Field>
        </div>
        <label className="check" style={{ borderBottom: 'none' }}>
          <input type="checkbox" checked={!!p.sin_fecha} onChange={(e) => set('sin_fecha', e.target.checked)} />
          <span>Sin fecha</span>
        </label>
        <div className="grid2">
          <Field label="Grupo">
            <input type="text" list="pend-grupos" value={p.grupo ?? ''} onChange={(e) => set('grupo', e.target.value || null)} />
          </Field>
          <Field label="Situación">
            <select value={p.situacion ?? ''} onChange={(e) => set('situacion', e.target.value || null)}>
              <option value="">—</option>
              {SITUACIONES.map((x) => <option key={x}>{x}</option>)}
            </select>
          </Field>
        </div>
        <div className="grid2">
          <Field label="Quién lo pide"><input type="text" value={p.pide ?? ''} onChange={(e) => set('pide', e.target.value || null)} /></Field>
          <Field label="Para qué diagnóstico"><input type="text" value={p.para ?? ''} onChange={(e) => set('para', e.target.value || null)} /></Field>
        </div>
        <datalist id="pend-grupos">{grupos.map((g) => <option key={g} value={g} />)}</datalist>
        <div className="grid2">
          <Field label="Área">
            <select value={p.area ?? ''} onChange={(e) => set('area', e.target.value || null)}>
              <option value="">—</option>
              {areas.map((a) => <option key={a}>{a}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Notas"><textarea value={p.notas ?? ''} onChange={(e) => set('notas', e.target.value)} /></Field>
      </div>
      {fallo && <p className="error">No se ha podido guardar: {fallo}</p>}
      <div className="row">
        <button className="btn" disabled={!p.titulo.trim() || guardando} onClick={() => hacer(() => guardarPendiente(p))}>Guardar</button>
        {p.id && !confirmar && <button className="btn danger" onClick={() => setConfirmar(true)}>Borrar</button>}
        {p.id && confirmar && (
          <>
            <span className="muted small">¿Borrar este pendiente?</span>
            <button className="btn danger sm" disabled={guardando} onClick={() => hacer(() => borrarPendiente(p.id!))}>Sí, borrar</button>
            <button className="btn ghost sm" onClick={() => setConfirmar(false)}>No</button>
          </>
        )}
      </div>
    </div>
  )
}
