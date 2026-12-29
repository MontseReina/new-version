import { LoQuePruebo } from '../cambios/LoQuePruebo'
import { EvaluacionCiclos } from '../ciclo/Evaluacion'
import { Plegable } from '../../components/ui'
import { Patron } from '../sama/Patron'
import { EpisodiosMes } from './Episodios'
import { HistaminaEpisodios } from './Histamina'
import { InformeConstantes } from './InformeConstantes'

/** Pilar Evaluaciones: el patrón de mis episodios (plegado), el registro de episodios del mes,
 *  la evaluación de mis ciclos, lo que pruebo cada mes para prevenir las disautonomías y las constantes
 *  por semanas para imprimir. Al imprimir solo sale el registro de constantes. */
export default function Evaluaciones() {
  return (
    <div>
      <div className="no-print">
        <h1>Evaluaciones</h1>
        {/* 0.55.0: Patrón (antes, tercera hoja de SAMA) vive aquí, plegado. Fuera «Objetivos de la semana». */}
        <Plegable id="eval-patron" title="Patrón">
          <Patron />
        </Plegable>
        <EpisodiosMes />
        <HistaminaEpisodios />
        <EvaluacionCiclos />
        <LoQuePruebo />
      </div>
      <InformeConstantes />
    </div>
  )
}
