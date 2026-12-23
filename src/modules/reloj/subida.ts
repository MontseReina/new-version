import type { RelojDia } from './tipos'

/**
 * De cuánto se partía antes de una taquicardia del reloj (desde la 0.47.0).
 * Se calcula al mirar cada día con las lecturas guardadas (`fc_puntos`), sin escribir nada: vale igual para los días anteriores.
 */
export type Subida = {
  /** Pulso de antes: mediana de las lecturas de ese rato previo. */
  antes: number
  /** Pulso más alto menos el de antes. */
  dif: number
  /** Lecturas a +30 o más, y lecturas que hay, en los 10 minutos desde que empieza. */
  altas: number
  lecturas: number
  /** Subida de 30 o más que se mantiene: 3 lecturas o más, y al menos la mitad de las de esos 10 minutos. */
  mantenida: boolean
  /** Pasos en los minutos previos y en los 10 primeros del rato. null = ese día no hay pasos del reloj. */
  pasosAntes: number | null
  pasosDurante: number | null
}

/** Subida de pulso del criterio de POTS en adultos (consensos HRS 2015 y NIH 2019). */
export const SUBIDA_POTS = 30
const FC_ALTA = 100
/** El pulso de antes se busca de 15 a 2 minutos antes; si hay menos de 2 lecturas, hasta 30 minutos antes. */
const ANTES_FIN = 2, ANTES_INI = [15, 30], ANTES_MIN_LECTURAS = 2
const VENTANA = 10, MANTENIDA_MIN = 3
/** Un rato de 10 minutos con más pasos que estos se señala como «andando». */
export const PASOS_ANDANDO = 60

const minDe = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5))
const mediana = (xs: number[]) => {
  const o = [...xs].sort((a, b) => a - b), m = o.length >> 1
  return Math.round(o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2)
}

/** Subida desde el pulso de antes hasta `pico`, para una taquicardia que empieza a las `hora`. null = sin lecturas previas. */
export function subidaDe(r: RelojDia | null, ayer: RelojDia | null, hora: string, pico: number): Subida | null {
  const t0 = minDe(hora)
  // Si empieza pasada la medianoche, los minutos previos están en el día anterior.
  const puntos = [...(ayer?.fc_puntos ?? []).map(([h, m, x]) => [minDe(h) - 1440, m, x] as const), ...(r?.fc_puntos ?? []).map(([h, m, x]) => [minDe(h), m, x] as const)]
  let previas: number[] = []
  let ini = ANTES_INI[0]
  for (ini of ANTES_INI) {
    previas = puntos.filter(([t, , max]) => t >= t0 - ini && t <= t0 - ANTES_FIN && max < FC_ALTA).map((p) => p[1])
    if (previas.length >= ANTES_MIN_LECTURAS) break
  }
  if (previas.length < ANTES_MIN_LECTURAS) return null
  const antes = mediana(previas)
  const durante = puntos.filter(([t]) => t >= t0 && t < t0 + VENTANA)
  const altas = durante.filter((p) => p[1] - antes >= SUBIDA_POTS).length
  const pp = r?.pasos_puntos
  const pasos = (a: number, b: number) => (pp?.length ? Math.round(pp.reduce((s, [h, n]) => (minDe(h) >= a && minDe(h) < b ? s + n : s), 0)) : null)
  return {
    antes, dif: pico - antes, altas, lecturas: durante.length,
    mantenida: pico - antes >= SUBIDA_POTS && altas >= MANTENIDA_MIN && altas * 2 >= durante.length,
    pasosAntes: t0 >= ini ? pasos(t0 - ini, t0) : null,
    pasosDurante: pasos(t0, t0 + VENTANA),
  }
}

/** Hora en la que empezó el rato alto del reloj al que pertenece una hora (±5 min), o la misma hora si no hay ninguno. */
export function inicioDelRato(r: RelojDia | null, hora: string): string {
  const t = minDe(hora)
  return r?.fc_altas?.find((a) => t >= minDe(a.hora) - 5 && t <= minDe(a.hora) + a.min + 4)?.hora ?? hora
}

export const conSigno = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0')
