import { useOuraDia } from '../oura/useOuraDia'
import { Ico } from '../../components/Icono'

const TIPOS: { [k: string]: string } = { breathing: 'Respiración', meditation: 'Meditación', relaxation: 'Relajación', rest: 'Descanso', nap: 'Siesta', body_status: 'Estado del cuerpo' }
/** Las sesiones que van en Emocional: las de regular el sistema nervioso (no las siestas ni el estado del cuerpo). */
const DE_EMOCIONAL = ['breathing', 'meditation', 'relaxation', 'rest']
const RESUMEN_ESTRES: { [k: string]: string } = { restored: 'recuperada', normal: 'normal', stressful: 'estresante' }
const hm = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}` : `${min} min`)

/**
 * Emocional (desde la 0.37.0): sesiones de respiración, meditación y relajación que registra Oura, y su lectura del
 * estrés del día (minutos de estrés alto y de recuperación), para verlo junto a lo anotado.
 */
export function SesionesOura({ date }: { date: string }) {
  const oura = useOuraDia(date)
  const ses = (oura?.sesiones ?? []).filter((s) => DE_EMOCIONAL.includes(s.tipo))
  const est = oura?.estres
  return (
    <div className="card sint-grupo">
      <h3><Ico n="oura" /> Del anillo Oura</h3>
      {ses.length > 0
        ? <ul className="ej-lista">{ses.map((s, i) => <li key={i} className="small"><strong>{s.inicio}</strong> · {TIPOS[s.tipo] ?? s.tipo} · {hm(s.min)}</li>)}</ul>
        : <p className="muted small" style={{ marginTop: 0 }}>Sin sesiones de respiración ni meditación este día.</p>}
      {est && (est.alto_min != null || est.recuperacion_min != null) && (
        <p className="small" style={{ marginBottom: 0 }}>
          Estrés del día (Oura): {est.alto_min != null && <><strong>{hm(est.alto_min)}</strong> de estrés alto</>}
          {est.recuperacion_min != null && <> · {hm(est.recuperacion_min)} de recuperación</>}
          {est.resumen && <> · día {RESUMEN_ESTRES[est.resumen] ?? est.resumen}</>}
        </p>
      )}
      <p className="muted small" style={{ marginBottom: 0 }}>Las sesiones salen cuando las inicias tú en la app de Oura (meditación, respiración, relajación o descanso guiados). El estrés lo calcula Oura solo durante el día con tu pulso, tu variabilidad, la temperatura y el movimiento: ponerte de pie o moverte también lo sube.</p>
    </div>
  )
}
