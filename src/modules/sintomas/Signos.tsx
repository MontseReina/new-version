import { useParams } from 'react-router-dom'
import { DateNav } from '../../components/DateNav'
import { Section , diaVacio } from '../../components/ui'
import { todayStr } from '../../lib/dates'
import { useDaily } from '../../store/useDaily'
import { Editor } from './Editor'
import { Grupos } from './Grupos'
import { gruposDeSignos, enlazarNauseas, type SintDia } from './logica'
import { useGrupos } from './useGrupos'
import { useCuboAuto } from '../sama/useCuboAuto'

/**
 * Signos y síntomas: desde la 0.51.0, todos los grupos que no son de Disautonomía, en este orden: energía, neurológico y
 * emocional, compresión, Ehlers-Danlos, los que antes iban debajo del ciclo (dolor, herpes, secreción, piel, cabello,
 * sexualidad) y digestión, hambre y heces; al final, un solo texto libre. Las reacciones al comer están en Nutrición e hidratación. Escribe en el mismo registro diario que Disautonomía
 * y Ciclo menstrual ('sintomas'): lo anotado antes se conserva.
 */
export default function Signos() {
  const date = useParams().date ?? todayStr()
  const { value: d, set, state, retry } = useDaily<SintDia>('sintomas', date)
  const { cfg, saveCfg, todos } = useGrupos()
  useCuboAuto(date, d, state)
  /** «Náuseas» sigue enlazada entre Digestión, Ehlers-Danlos y el episodio (0.29.1). */
  const setGrupos = (patch: SintDia | ((actual: SintDia) => SintDia)) =>
    set((a) => enlazarNauseas(a, { ...a, ...(typeof patch === 'function' ? patch(a) : patch) }, todos))
  const { resto, texto } = gruposDeSignos(todos, d)
  const estado = state === 'cargando' ? 'Cargando…' : state === 'guardando' ? 'Guardando…' : state === 'error' ? 'Sin guardar' : diaVacio(d) ? 'Sin anotar' : 'Guardado'

  return (
    <div>
      <h1>Signos y síntomas</h1>
      <DateNav date={date} base="/signos" sub={estado} />
      {state === 'error' && (
        <div className="notice small">No se ha podido guardar. Revisa la conexión. <button type="button" className="btn sm secondary" onClick={() => void retry()}>Reintentar</button></div>
      )}

      <Grupos grupos={resto} d={d} set={setGrupos} date={date} acciones={cfg?.acciones} disabled={state === 'cargando'} plegables />
      <Grupos grupos={texto} d={d} set={setGrupos} date={date} acciones={cfg?.acciones} disabled={state === 'cargando'} plegables />

      <Section title="Editar mis grupos">
        <Editor grupos={todos} acciones={cfg?.acciones ?? []} guardar={(g) => void saveCfg({ grupos: g })} guardarAcciones={(a) => void saveCfg({ acciones: a })} />
      </Section>
    </div>
  )
}
