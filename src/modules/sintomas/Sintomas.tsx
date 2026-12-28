import { useNavigate, useParams } from 'react-router-dom'
import { DateNav } from '../../components/DateNav'
import { diaVacio } from '../../components/ui'
import { todayStr } from '../../lib/dates'
import { useDaily } from '../../store/useDaily'
import Ciclo from '../ciclo/Ciclo'
import type { SintDia } from './logica'

/** Ciclo menstrual: el ciclo (hasta el calendario) y, debajo, sus grupos: dolor, secreción, piel, cabello… (desde la 0.33.0,
 *  digestión, hambre, heces, micciones y el texto libre están en Signos y síntomas). */
export default function Sintomas() {
  const date = useParams().date ?? todayStr()
  const nav = useNavigate()
  const { value: d, set, state, retry } = useDaily<SintDia>('sintomas', date)
  const estado = state === 'cargando' ? 'Cargando…' : state === 'guardando' ? 'Guardando…' : state === 'error' ? 'Sin guardar' : diaVacio(d) ? 'Sin anotar' : 'Guardado'

  return (
    <div>
      <h1>Ciclo menstrual</h1>
      <DateNav date={date} base="/sintomas" sub={estado} />
      {state === 'error' && (
        <div className="notice small">No se ha podido guardar. Revisa la conexión. <button type="button" className="btn sm secondary" onClick={() => void retry()}>Reintentar</button></div>
      )}

      <Ciclo date={date} onDate={(x) => nav('/sintomas/' + x)} sintDia={d} />

      <p className="muted small">Aquí solo se registra la regla. Dolor, secreción, piel, cabello y el resto de síntomas se anotan en Signos y síntomas. La temperatura de cada noche llega sola desde Oura y confirma la ovulación real.</p>
    </div>
  )
}
