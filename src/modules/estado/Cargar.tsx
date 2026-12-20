import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { todayStr } from '../../lib/dates'
import { useSettings } from '../../store/useSettings'
import { borrarPendiente, guardarPendiente, usePendientes } from '../pendientes/store'
import { leerCarga, unir, type EstadoCfg } from './logica'

function descifrar(datos: string): string | null {
  try {
    const bin = atob(datos.replace(/-/g, '+').replace(/_/g, '/'))
    return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
  } catch { return null }
}

/** Carga Mi estado desde un enlace: los datos viajan en el propio enlace y se guardan en la cuenta de la usuaria.
 *  Solo añade, salvo que el enlace pida actualizar (y entonces lo dice en pantalla): lo que ya tiene (mismo identificador, o un pendiente con el mismo título) no se toca. */
export default function CargarEstado() {
  const { datos } = useParams()
  const nav = useNavigate()
  const [cfg, save] = useSettings<EstadoCfg>('estado')
  const { lista } = usePendientes()
  const [paso, setPaso] = useState<'' | 'guardando' | 'error'>('')
  const c = useMemo(() => { const t = datos ? descifrar(datos) : null; return t ? leerCarga(t) : null }, [datos])
  const igual = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
  const nuevos = (c?.pendientes ?? []).filter((p) => !(lista ?? []).some((x) => x.id === p.id || igual(x.titulo, p.titulo)))

  const cambian = c?.actualizar ? (lista ?? []).flatMap((x) => { const p = c.pendientes.find((q) => x.id === q.id || igual(x.titulo, q.titulo)); return p && x.estado === 'pendiente' ? [{ x, p }] : [] }) : []
  const fuera = c?.quitar.length ? (lista ?? []).filter((x) => x.estado === 'pendiente' && c.quitar.some((t) => igual(t, x.titulo))) : []

  const guardar = async () => {
    if (!c || !cfg || !lista) return
    setPaso('guardando')
    try {
      for (const p of nuevos) {
        await guardarPendiente({ id: p.id, titulo: p.titulo, prioridad: p.prioridad, dia: p.dia || todayStr(), sin_fecha: !p.dia, grupo: p.grupo, situacion: p.situacion, notas: p.notas, pide: p.pide, para: p.para, estado: 'pendiente' })
      }
      for (const { x, p } of cambian) await guardarPendiente({ ...x, grupo: p.grupo, situacion: p.situacion, notas: p.notas, pide: p.pide, para: p.para })
      // Lo que se quita de Pendientes pasa antes a las fichas: primero se guardan ellas.
      await save(unir(cfg, c.estado, c.actualizar))
      for (const x of fuera) await borrarPendiente(x.id!)
      nav('/estado', { replace: true })
    } catch { setPaso('error') }
  }
  return (
    <div>
      <h1>Cargar Mi estado</h1>
      {!c ? (
        <div className="card"><p>El enlace no trae datos válidos. No se ha cambiado nada.</p><Link className="btn secondary" to="/estado">Ir a Mi estado</Link></div>
      ) : !cfg || !lista ? <p className="muted">Cargando…</p> : (
        <div className="card">
          <p>Este enlace trae:</p>
          <ul>
            <li>{c.estado.diagnosticos?.length ?? 0} diagnósticos</li>
            <li>{c.estado.pautas?.length ?? 0} cosas que haces</li>
            <li>{c.estado.dudas?.length ?? 0} dudas por confirmar</li>
            <li>{nuevos.length} pendientes nuevos{nuevos.length < c.pendientes.length ? ` (${c.pendientes.length - nuevos.length} ya los tienes)` : ''}</li>
            {cambian.length > 0 && <li>Se reordenan {cambian.length} pendientes que ya tienes</li>}
            {fuera.length > 0 && <li>Se quitan de Pendientes: {fuera.map((x) => x.titulo).join(' · ')}</li>}
          </ul>
          <p className="muted small">{c.actualizar ? 'Tus citas, el resto de pendientes y los estados que hayas cambiado se conservan.' : 'Se añaden a tu cuenta. Tus pendientes, tus citas y lo que ya hayas cambiado en Mi estado se conservan.'}</p>
          {paso === 'error' && <div className="notice small">No se ha podido guardar todo. Revisa la conexión y vuelve a pulsar: no se duplica nada.</div>}
          <div className="row">
            <button type="button" className="btn" disabled={paso === 'guardando'} onClick={() => void guardar()}>{paso === 'guardando' ? 'Guardando…' : 'Guardar en mi cuenta'}</button>
            <Link className="btn ghost" to="/estado">Cancelar</Link>
          </div>
        </div>
      )}
    </div>
  )
}
