import { Ico } from '../../components/Icono'
import { useOuraDia } from '../oura/useOuraDia'
import { useRelojDia } from '../reloj/useRelojDia'

/** Nombres de los entrenamientos de Oura en español; lo que no esté aquí sale tal cual. */
const ACTIVIDADES: { [k: string]: string } = {
  walking: 'Caminar', running: 'Correr', cycling: 'Bicicleta', yoga: 'Yoga', pilates: 'Pilates', swimming: 'Natación', dancing: 'Baile',
  strengthTraining: 'Fuerza', strength_training: 'Fuerza', hiking: 'Senderismo', stretching: 'Estiramientos', elliptical: 'Elíptica',
  rowing: 'Remo', padel: 'Pádel', tennis: 'Tenis', housework: 'Tareas de casa', gardening: 'Jardinería', meditation: 'Meditación',
  hiit: 'HIIT', crossTraining: 'Entrenamiento cruzado', other: 'Otro', unknown: 'Actividad',
}
const INTENSIDAD = { easy: 'suave', moderate: 'moderada', hard: 'intensa' } as const
const nombreAct = (a: string) => ACTIVIDADES[a] ?? ACTIVIDADES[a.replace(/[_\s](\w)/g, (_, c: string) => c.toUpperCase())] ?? a.charAt(0).toUpperCase() + a.slice(1).replace(/_/g, ' ')
const hm = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}` : `${min} min`)
const num = (n: number) => n.toLocaleString('es-ES')

/**
 * Lo que llega solo a Ejercicio (desde la 0.36.0): pasos del reloj y del anillo, movimiento del día y entrenamientos
 * de Oura, y los ratos de pulso a 100 lpm o más mientras se movía o entrenaba (para ver qué esfuerzo dispara la FC).
 */
export function EjercicioDelDia({ date }: { date: string }) {
  const oura = useOuraDia(date)
  const reloj = useRelojDia(date)
  const act = oura?.actividad
  const entrenos = oura?.entrenos ?? []
  const altas = (oura?.fc_altas ?? []).filter((x) => x.contexto === 'movimiento' || x.contexto === 'entreno')
  const activos = (act?.alta_min ?? 0) + (act?.media_min ?? 0)
  if (!act && !entrenos.length && reloj?.pasos == null) {
    return <div className="card sint-grupo"><h3><Ico n="reloj" /> Del reloj y del anillo</h3><p className="muted small" style={{ margin: 0 }}>Aún no hay pasos ni entrenamientos de este día.</p></div>
  }
  return (
    <div className="card sint-grupo">
      <h3><Ico n="reloj" /> Del reloj y del anillo</h3>
      <div className="grid2">
        <div><div className="muted small">Pasos · reloj</div><strong className="ej-num">{reloj?.pasos != null ? num(reloj.pasos) : '—'}</strong></div>
        <div><div className="muted small">Pasos · Oura</div><strong className="ej-num">{act?.pasos != null ? num(act.pasos) : '—'}</strong></div>
      </div>
      {act && (
        <p className="small" style={{ marginBottom: 0 }}>
          Movimiento (Oura): <strong>{hm(activos)}</strong> activa{act.baja_min != null && <> · {hm(act.baja_min)} de actividad suave</>}
          {act.sentada_min != null && <> · {hm(act.sentada_min)} sentada</>}
          {act.puntuacion != null && <> · puntuación {act.puntuacion}</>}
        </p>
      )}
      {entrenos.length > 0 && (
        <>
          <div className="muted small" style={{ marginTop: '.6rem' }}>Entrenamientos que ha detectado o anotado Oura</div>
          <ul className="ej-lista">
            {entrenos.map((e, i) => (
              <li key={i} className="small"><strong>{e.inicio}</strong> · {nombreAct(e.actividad)} · {hm(e.min)}{e.intensidad ? ` · ${INTENSIDAD[e.intensidad]}` : ''}</li>
            ))}
          </ul>
        </>
      )}
      {altas.length > 0 && (
        <>
          <div className="muted small" style={{ marginTop: '.6rem' }}>Pulso a 100 lpm o más al moverte (Oura)</div>
          <ul className="ej-lista">
            {altas.map((x, i) => <li key={i} className="small"><strong>{x.hora}</strong> · hasta {x.fc} lpm · {hm(x.min)}{x.contexto === 'entreno' ? ' · en un entrenamiento' : ''}</li>)}
          </ul>
        </>
      )}
      <p className="muted small" style={{ marginBottom: 0 }}>Los pasos del reloj llegan con Health Auto Export; los de Oura, de su app. Son medidas distintas y pueden no coincidir.</p>
    </div>
  )
}
