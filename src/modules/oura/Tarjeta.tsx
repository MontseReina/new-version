import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { fmtDate, fmtDateTime } from '../../lib/dates'
import { DEMO } from '../../store/repo'
import { atajo, conectar, desconectar, sincronizar, type EstadoOura } from './conexion'

const HORAS = 'Se actualiza al abrir la app, a las 10:30, a las 22:00 y, con el atajo del iPhone, al cerrar la app de Oura.'

/** Tarjeta de arriba de Oura Ring: estado de la conexión con el anillo. */
export function TarjetaOura({ o, onDemo }: { o: EstadoOura; onDemo: () => void }) {
  const [params] = useSearchParams()
  const [confirmar, setConfirmar] = useState(false)
  const vuelta = params.get('oura')

  if (DEMO) {
    return (
      <div className="card tight row between">
        <div>
          <strong>Conectado</strong> <span className="tag verde">Oura Gen3</span>
          <div className="muted small">Última sincronización: hoy, 10:30 · {HORAS.toLowerCase()}</div>
        </div>
        <div className="row">
          <button className="btn sm" onClick={onDemo}>Sincronizar ahora</button>
          <button className="btn sm ghost" onClick={onDemo}>Desconectar</button>
        </div>
      </div>
    )
  }
  if (o.conectado === null) return <p className="muted small">Comprobando la conexión con Oura…</p>

  return (
    <div className="card tight">
      <div className="row between">
        <div><strong>Anillo Oura</strong> {o.conectado && <span className="tag verde">Conectado</span>}</div>
        {o.conectado
          ? <button className="btn sm secondary" disabled={o.sincronizando} onClick={() => { void sincronizar() }}>{o.sincronizando ? 'Sincronizando…' : 'Sincronizar ahora'}</button>
          : <button className="btn sm" disabled={!o.configurado} onClick={() => { void conectar() }}>Conectar con Oura</button>}
      </div>
      {o.conectado ? (
        <>
          <p className="muted small" style={{ margin: '.3rem 0 0' }}>
            {o.ultima ? `Última sincronización: ${fmtDateTime(o.ultima)}. ` : 'Aún sin sincronizar. '}{HORAS}{' '}
            {!confirmar && <button type="button" className="linkbtn small" onClick={() => setConfirmar(true)}>Desconectar</button>}
            {confirmar && (
              <>
                ¿Desconectar? Lo ya traído se queda en la app.{' '}
                <button type="button" className="linkbtn small" onClick={() => { setConfirmar(false); void desconectar() }}>Sí</button>{' · '}
                <button type="button" className="linkbtn small" onClick={() => setConfirmar(false)}>No</button>
              </>
            )}
          </p>
          {!o.historicoCompleto && (
            <p className="small" style={{ margin: '.3rem 0 0' }}>
              Trayendo tu último año de Oura{o.historicoHasta ? `: ya hasta el ${fmtDate(o.historicoHasta)}` : ''}… Puedes seguir usando la app; si la cierras, sigue sola cada media hora.
            </p>
          )}
          {o.historicoCompleto && o.desde && <p className="muted small" style={{ margin: '.3rem 0 0' }}>Histórico completo: datos desde el {fmtDate(o.desde)}.</p>}
          {o.sinPermiso.length > 0 && (
            <p className="muted small" style={{ margin: '.3rem 0 0' }}>
              Oura no deja leer: {o.sinPermiso.join(', ')}. Si quieres verlos, hay que marcarlos en la aplicación de desarrolladora de Oura y volver a conectar.
            </p>
          )}
        </>
      ) : (
        <p className="muted small" style={{ margin: '.3rem 0 0' }}>
          {!o.configurado
            ? 'La conexión con Oura todavía no está preparada en el servidor.'
            : vuelta === 'cancelado' ? 'No se ha dado el permiso en Oura.'
            : vuelta === 'error' ? 'Oura no ha completado la conexión. Vuelve a intentarlo.'
            : 'Sin conectar. Al conectar, Oura te pide permiso; la app solo lee tus datos, no cambia nada en tu cuenta de Oura.'}
        </p>
      )}
      {o.conectado && <AtajoIphone o={o} />}
      {o.error && <p className="error small" style={{ margin: '.3rem 0 0' }}>{o.error}</p>}
    </div>
  )
}

/**
 * Atajo del iPhone (0.41.0): al cerrar la app de Oura, una automatización de Atajos llama a la dirección de la usuaria
 * y La Loba trae los datos en ese momento (como el reloj con Health Auto Export). La dirección completa solo se ve al crearla.
 */
function AtajoIphone({ o }: { o: EstadoOura }) {
  const [abierto, setAbierto] = useState(false)
  const [url, setUrl] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [copiado, setCopiado] = useState(false)
  const llamar = async (accion: 'atajo_activar' | 'atajo_desactivar') => {
    setOcupado(true)
    const u = await atajo(accion)
    setUrl(u); setOcupado(false)
  }
  const copiar = async () => {
    if (!url) return
    try { await navigator.clipboard.writeText(url); setCopiado(true); setTimeout(() => setCopiado(false), 2000) } catch { /* sin portapapeles: se copia a mano */ }
  }
  return (
    <div style={{ marginTop: '.5rem' }}>
      <button type="button" className="linkbtn small" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>
        📲 Atajo del iPhone: {o.atajo || DEMO ? 'activo' : 'sin crear'}{o.atajoUltima ? ` · última llamada ${fmtDateTime(o.atajoUltima)}` : ''} {abierto ? '▴' : '▾'}
      </button>
      {abierto && <div className="small">
        <p style={{ margin: '.3rem 0' }}>Al cerrar la app de Oura en el iPhone, La Loba trae tus datos en ese momento: no hay que esperar a las 10:30.</p>
        {url ? <div className="reloj-url">
          <div><b>Tu dirección</b> (funciona como una contraseña, no la compartas):</div>
          <code className="small">{url}</code>
          <div className="row" style={{ gap: '.5rem', marginTop: '.4rem' }}>
            <button type="button" className="btn sm" onClick={() => void copiar()}>{copiado ? 'Copiada ✓' : 'Copiar dirección'}</button>
          </div>
          <ol style={{ paddingLeft: '1.2rem' }}>
            <li>En <b>Atajos</b> → <b>Automatización</b> → <b>Nueva automatización</b> → <b>App</b> → elige <b>Oura</b> → marca <b>«Se cierra»</b> (quita «Se abre») → <b>Ejecutar inmediatamente</b> → <b>Siguiente</b> → <b>Nuevo atajo en blanco</b>.</li>
            <li>Añade <b>Esperar</b> → 10 segundos (para que Oura termine de subir la noche).</li>
            <li>Añade <b>Obtener contenido de URL</b> y pega la dirección. Toca la flechita → <b>Método: POST</b>.</li>
            <li>Si quieres ver el resultado: añade <b>Obtener valor del diccionario</b> → clave <b>mensaje</b>, y después <b>Mostrar notificación</b> con ese valor. Te dirá tu disposición y tu sueño de hoy, o que Oura aún no tiene la noche.</li>
            <li>Pruébalo: abre Oura, espera a que salgan las puntuaciones y ciérrala.</li>
          </ol>
        </div> : <div className="row" style={{ gap: '.5rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn sm" disabled={ocupado} onClick={() => void llamar('atajo_activar')}>{o.atajo ? 'Crear una dirección nueva' : 'Crear mi dirección'}</button>
          {o.atajo && <button type="button" className="btn sm secondary" disabled={ocupado} onClick={() => void llamar('atajo_desactivar')}>Quitar el atajo</button>}
        </div>}
        {o.atajo && !url && <p className="muted" style={{ margin: '.3rem 0 0' }}>Crear una dirección nueva deja sin valor la anterior: habría que pegar la nueva en el atajo.</p>}
      </div>}
    </div>
  )
}
