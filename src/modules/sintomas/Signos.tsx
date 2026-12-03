import { useParams } from 'react-router-dom'
import { DateNav } from '../../components/DateNav'
import { Section } from '../../components/ui'
import { todayStr } from '../../lib/dates'
import { useDaily } from '../../store/useDaily'
import { Editor } from './Editor'
import { Grupos } from './Grupos'
import { Reacciones } from './Reacciones'
import { gruposDePagina, enlazarNauseas, type SintDia } from './logica'
import { useGrupos } from './useGrupos'

/**
 * Signos y síntomas (desde la 0.33.0): digestión, hambre, heces y micciones; las reacciones al comer y,
 * al final, el texto libre de otros signos y síntomas. Escribe en el mismo registro diario que Disautonomía
 * y Ciclo menstrual ('sintomas'): lo anotado antes se conserva.
 */
export default function Signos() {
  const date = useParams().date ?? todayStr()
  const { value: d, set, state, retry } = useDaily<SintDia>('sintomas', date)
  const { cfg, saveCfg, todos } = useGrupos()
  /** «Náuseas» sigue enlazada entre Digestión, Ehlers-Danlos y el episodio (0.29.1). */
  const setGrupos = (patch: SintDia | ((actual: SintDia) => SintDia)) =>
    set((a) => enlazarNauseas(a, { ...a, ...(typeof patch === 'function' ? patch(a) : patch) }, todos))
  const grupos = gruposDePagina(todos, 'sintomas')
  const texto = grupos.filter((g) => g.tipo === 'texto')
  const resto = grupos.filter((g) => g.tipo !== 'texto')
  const estado = state === 'cargando' ? 'Cargando…' : state === 'guardando' ? 'Guardando…' : state === 'error' ? 'Sin guardar' : 'Guardado'

  return (
    <div>
      <h1>Signos y síntomas</h1>
      <DateNav date={date} base="/signos" sub={estado} />
      {state === 'error' && (
        <div className="notice small">No se ha podido guardar. Revisa la conexión. <button type="button" className="btn sm secondary" onClick={() => void retry()}>Reintentar</button></div>
      )}

      <Grupos grupos={resto} d={d} set={setGrupos} date={date} acciones={cfg?.acciones} disabled={state === 'cargando'} />
      <fieldset className="sint" disabled={state === 'cargando'}>
        <Reacciones d={d} set={set} date={date} />
      </fieldset>
      <Grupos grupos={texto} d={d} set={setGrupos} date={date} acciones={cfg?.acciones} disabled={state === 'cargando'} />

      <Section title="Editar mis grupos">
        <Editor grupos={todos} acciones={cfg?.acciones ?? []} guardar={(g) => void saveCfg({ grupos: g })} guardarAcciones={(a) => void saveCfg({ acciones: a })} />
      </Section>
    </div>
  )
}
