import { useNavigate, useParams } from 'react-router-dom'
import { DateNav } from '../../components/DateNav'
import { Section } from '../../components/ui'
import { todayStr } from '../../lib/dates'
import { useDaily } from '../../store/useDaily'
import Ciclo from '../ciclo/Ciclo'
import { Editor } from './Editor'
import { Grupos } from './Grupos'
import { gruposDePagina, enlazarNauseas, type SintDia } from './logica'
import { useGrupos } from './useGrupos'

/** Ciclo menstrual: el ciclo (hasta el calendario) y, debajo, sus grupos: dolor, secreción, piel, cabello… (desde la 0.33.0,
 *  digestión, hambre, heces, micciones y el texto libre están en Signos y síntomas). */
export default function Sintomas() {
  const date = useParams().date ?? todayStr()
  const nav = useNavigate()
  const { value: d, set, state, retry } = useDaily<SintDia>('sintomas', date)
  const { cfg, saveCfg, todos } = useGrupos()
  /** Cambios de los grupos con «Náuseas» enlazada entre Digestión, Ehlers-Danlos y el episodio (0.29.1). */
  const setGrupos = (patch: SintDia | ((actual: SintDia) => SintDia)) =>
    set((a) => enlazarNauseas(a, { ...a, ...(typeof patch === 'function' ? patch(a) : patch) }, todos))
  const grupos = gruposDePagina(todos, 'ciclo')
  const estado = state === 'cargando' ? 'Cargando…' : state === 'guardando' ? 'Guardando…' : state === 'error' ? 'Sin guardar' : 'Guardado'

  return (
    <div>
      <h1>Ciclo menstrual</h1>
      <DateNav date={date} base="/sintomas" sub={estado} />
      {state === 'error' && (
        <div className="notice small">No se ha podido guardar. Revisa la conexión. <button type="button" className="btn sm secondary" onClick={() => void retry()}>Reintentar</button></div>
      )}

      <Ciclo date={date} onDate={(x) => nav('/sintomas/' + x)} sintDia={d} />

      <Grupos grupos={grupos} d={d} set={setGrupos} date={date} acciones={cfg?.acciones} disabled={state === 'cargando'} />
      <p className="muted small">La temperatura de cada noche llega sola desde Oura y confirma la ovulación real. Los episodios, las constantes y la energía se anotan en Disautonomía; digestión, heces, micciones y reacciones al comer, en Signos y síntomas; la hidratación, en Nutrición e hidratación.</p>

      <Section title="Editar mis grupos">
        <Editor grupos={todos} acciones={cfg?.acciones ?? []} guardar={(g) => void saveCfg({ grupos: g })} guardarAcciones={(a) => void saveCfg({ acciones: a })} />
      </Section>
    </div>
  )
}
