/**
 * Energía del día para el pacing (desde la 0.39.0): cinco datos de la mañana, cada uno comparado con la propia media
 * de la usuaria, y un semáforo que los resume. Orientativo: no sustituye a lo que nota ni al criterio médico.
 */
import { addDays } from '../../lib/dates'
import type { Fase } from '../ciclo/logica'
import type { OuraDia } from '../oura/tipos'

export type NivelE = 'bien' | 'regular' | 'mal'
export type FactorE = { id: string; nombre: string; valor: string; nivel: NivelE; texto: string }
export type ColorE = 'verde' | 'ambar' | 'rojo'
export type Energia = { factores: FactorE[]; color: ColorE | null; titulo: string; consejo: string }

const media = (xs: (number | null | undefined)[]) => { const ok = xs.filter((x): x is number => x != null); return ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : null }
const n0 = (v: number) => Math.round(v).toLocaleString('es-ES')
const PUNTOS: Record<NivelE, number> = { bien: 0, regular: 1, mal: 2 }

export const SEMAFORO: Record<ColorE, { titulo: string; consejo: string }> = {
  verde: {
    titulo: 'Energía alta',
    consejo: 'Hoy puedes aprovechar: las tareas de casa con pausas y algo de movimiento suave, como un paseo corto o ejercicios de piernas sentada o tumbada. Sin pasarte: guarda energía para mañana.',
  },
  ambar: {
    titulo: 'Energía media',
    consejo: 'Hoy, lo básico con calma: ducha, comida y tareas ligeras repartidas en tramos cortos con descansos. Como mucho, un paseo corto y llano.',
  },
  rojo: {
    titulo: 'Energía baja: hoy no es el día',
    consejo: 'Hoy tómatelo con calma: solo lo imprescindible, la ducha mejor sentada, descansos tumbada a lo largo del día y nada de ejercicio. Hidrátate bien.',
  },
}

/**
 * `hoy`: documento de Oura del día (su noche y su disposición). `previos`: los 30 días anteriores. `ayer`: el día anterior
 * (su actividad). `fase` y `critica`: fase del ciclo de hoy y si está en la ventana crítica (días antes de la regla).
 */
export function energiaDelDia(hoy: OuraDia | null, previos: { day: string; value: OuraDia }[], ayer: OuraDia | null, fase: Fase | null, critica: boolean): Energia {
  const f: FactorE[] = []
  const n = hoy?.noche

  const mVfc = media(previos.map((r) => r.value.noche?.vfc_media))
  if (n?.vfc_media != null && mVfc != null) {
    const p = Math.round((100 * (n.vfc_media - mVfc)) / mVfc)
    const nivel: NivelE = p >= 5 ? 'bien' : p <= -10 ? 'mal' : 'regular'
    f.push({ id: 'vfc', nombre: 'Variabilidad (VFC) de la noche', valor: `${n.vfc_media} ms · media ${n0(mVfc)}`, nivel,
      texto: nivel === 'bien' ? `Un ${p} % por encima de tu media: tu sistema nervioso ha descansado bien.` : nivel === 'mal' ? `Un ${-p} % por debajo de tu media: tu cuerpo amanece más cargado de lo habitual.` : 'En tu rango habitual.' })
  }

  const mFc = media(previos.map((r) => r.value.noche?.fc_min))
  if (n?.fc_min != null && mFc != null) {
    const d = Math.round(n.fc_min - mFc)
    const nivel: NivelE = d <= -1 ? 'bien' : d >= 3 ? 'mal' : 'regular'
    f.push({ id: 'fc', nombre: 'Pulso en reposo (el más bajo de la noche)', valor: `${n.fc_min} lpm · media ${n0(mFc)}`, nivel,
      texto: nivel === 'bien' ? 'Por debajo de tu media: buena recuperación.' : nivel === 'mal' ? `${d} latidos por encima de tu media: el corazón ha trabajado más esta noche (cansancio, estrés, una cena tardía o el ciclo).` : 'En tu rango habitual.' })
  }

  const disp = hoy?.disposicion?.puntuacion
  if (disp != null) {
    const nivel: NivelE = disp >= 85 ? 'bien' : disp >= 70 ? 'regular' : 'mal'
    f.push({ id: 'disposicion', nombre: 'Disposición de Oura', valor: `${disp} de 100`, nivel,
      texto: nivel === 'bien' ? 'Oura te ve recuperada.' : nivel === 'mal' ? 'Por debajo de 70: Oura recomienda bajar el ritmo.' : 'Entre 70 y 84: recuperación correcta, sin excesos.' })
  }

  const t = hoy?.disposicion?.temp_desv
  if (fase || t != null) {
    const nombreFase = fase === 'lutea' ? 'fase lútea' : fase === 'menstrual' ? 'regla' : fase === 'ovulatoria' ? 'ovulación' : fase === 'folicular' ? 'fase folicular' : null
    const alta = t != null && t >= 0.8
    const nivel: NivelE = alta || critica ? 'mal' : fase === 'lutea' || fase === 'menstrual' ? 'regular' : 'bien'
    f.push({ id: 'temperatura', nombre: 'Temperatura y fase del ciclo', valor: [t != null ? `${t > 0 ? '+' : ''}${t.toLocaleString('es-ES', { maximumFractionDigits: 1 })} °C` : null, nombreFase, critica ? 'ventana crítica' : null].filter(Boolean).join(' · '), nivel,
      texto: alta ? 'Temperatura bastante por encima de lo habitual: puede ser el ciclo, pero también una infección o falta de descanso. Mejor un día tranquilo.'
        : critica ? 'Estás en los días antes de la regla, con más desajuste hormonal y más predisposición a las disautonomías: menos actividad.'
          : fase === 'lutea' ? 'Fase lútea: la progesterona sube la temperatura y suele bajar la tolerancia al esfuerzo. Mejor actividad algo menor.'
            : fase === 'menstrual' ? 'Regla: el cuerpo gasta más; dosifica la actividad.'
              : 'Fase folicular u ovulación: suele ser la mejor fase para moverse.' })
  }

  const act = ayer?.actividad
  if (act) {
    const activos = (act.alta_min ?? 0) + (act.media_min ?? 0)
    const mAct = media(previos.map((r) => r.value.actividad ? (r.value.actividad.alta_min ?? 0) + (r.value.actividad.media_min ?? 0) : null))
    const fuerte = (ayer?.entrenos ?? []).some((e) => e.intensidad === 'hard' || (e.intensidad === 'moderate' && e.min >= 20))
    const nivel: NivelE = fuerte || (mAct != null && activos > mAct * 1.4 && activos >= 20) ? 'mal' : mAct != null && activos < mAct * 0.8 ? 'bien' : 'regular'
    f.push({ id: 'carga', nombre: 'Carga del día anterior', valor: `${activos} min activa${act.pasos != null ? ` · ${n0(act.pasos)} pasos` : ''}`, nivel,
      texto: nivel === 'mal' ? 'Ayer te moviste más de lo habitual: el cansancio tras el esfuerzo puede llegar hoy o mañana.' : nivel === 'bien' ? 'Ayer fue un día tranquilo: llegas con reserva.' : 'Ayer, una carga parecida a la habitual.' })
  }

  // Semáforo: hacen falta al menos dos datos. Con la disposición por debajo de 60, rojo directamente.
  if (f.length < 2) return { factores: f, color: null, titulo: 'Faltan datos de Oura de esta noche', consejo: 'Abre la app de Oura para que el anillo se sincronice. Mientras, guíate por cómo te encuentras.' }
  const prom = f.reduce((a, x) => a + PUNTOS[x.nivel], 0) / f.length
  const color: ColorE = (disp != null && disp < 60) || prom >= 1.2 ? 'rojo' : prom >= 0.6 ? 'ambar' : 'verde'
  return { factores: f, color, ...SEMAFORO[color] }
}

/** Días anteriores a `date` (sin incluirlo), hasta `n`. */
export const previosDe = (filas: { day: string; value: OuraDia }[], date: string, n = 30) => filas.filter((r) => r.day < date && r.day >= addDays(date, -n))
