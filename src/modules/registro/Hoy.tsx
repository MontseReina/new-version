import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { addDays, nowHM, todayStr } from '../../lib/dates'
import { getDaily } from '../../store/repo'
import { useSettings } from '../../store/useSettings'
import { objetivo, total, type HidraCfg } from '../hidratacion/logica'
import { totalCubo, type SamaDia } from '../sama/logica'
import { Bloque } from '../../components/Ayuda'
import { aMin, type NutriCfg } from '../nutricion/logica'
import type { SintCfg } from '../sintomas/logica'
import type { SuplCfg } from '../suplementos/logica'
import { apartadosDelDia, type DatosDia } from './logica'
import { Icono, hayIcono } from '../../components/Icono'

const LARGO = 2 * Math.PI * 84
/** Nombres cortos para los círculos de Inicio. */
const CORTO: { [id: string]: string } = { disautonomia: 'Tensión', signos: 'Signos', sama: 'Cubo', suplementos: 'Suplem.', nutricion: 'Comidas', hidratacion: 'Agua' }
const MODULOS = ['sintomas', 'suplementos', 'nutricion', 'hidratacion', 'sama'] as const
type Dias = Pick<DatosDia, (typeof MODULOS)[number]>

/** Lo que queda por rellenar hoy, apartado por apartado, como en Huma: una sola lista con lo pendiente y,
 *  debajo, lo que ya está completo. Toda la fila lleva a su pantalla. Se relee al volver a la pestaña. */
export function RegistroHoy() {
  const hoy = todayStr()
  const [dias, setDias] = useState<Dias | null>(null)
  const [vuelta, setVuelta] = useState(0)
  const [ahora, setAhora] = useState(() => aMin(nowHM()) ?? 0)
  useEffect(() => {
    let alive = true
    Promise.all(MODULOS.map((m) => getDaily(m, hoy).then((v) => v ?? {}))).then(
      (vs) => { if (alive) setDias(Object.fromEntries(MODULOS.map((m, i) => [m, vs[i]])) as unknown as Dias) },
      () => { if (alive) setDias(null) },
    )
    return () => { alive = false }
  }, [hoy, vuelta])
  useEffect(() => {
    const t = window.setInterval(() => setAhora(aMin(nowHM()) ?? 0), 60000)
    const ver = () => { if (document.visibilityState === 'visible') { setVuelta((n) => n + 1); setAhora(aMin(nowHM()) ?? 0) } }
    document.addEventListener('visibilitychange', ver)
    return () => { window.clearInterval(t); document.removeEventListener('visibilitychange', ver) }
  }, [])
  const [sintCfg] = useSettings<SintCfg>('sintomas')
  const [suplCfg] = useSettings<SuplCfg>('suplementos')
  const [nutriCfg] = useSettings<NutriCfg>('nutricion')
  const [hidraCfg] = useSettings<HidraCfg>('hidratacion')
  const listos = dias && sintCfg && suplCfg && nutriCfg && hidraCfg
  const apartados = useMemo(
    () => (listos ? apartadosDelDia({ ...dias!, sintCfg, suplCfg, nutriCfg, hidraCfg }, hoy, ahora) : []),
    [listos, dias, sintCfg, suplCfg, nutriCfg, hidraCfg, hoy, ahora],
  )
  // Cubo de anoche y de anteanoche, para la cifra de Inicio (solo lectura).
  const [cubos, setCubos] = useState<[number | null, number | null]>([null, null])
  useEffect(() => {
    let alive = true
    Promise.all([getDaily<SamaDia>('sama', addDays(hoy, -1)), getDaily<SamaDia>('sama', addDays(hoy, -2))]).then(([a, b]) => alive && setCubos([totalCubo(a), totalCubo(b)]), () => {})
    return () => { alive = false }
  }, [hoy, vuelta])
  if (!listos) return <p className="nl-sub">Cargando…</p>

  const quedan = apartados.filter((a) => !a.completo)
  const hechos = apartados.length - quedan.length
  const sig = quedan.find((a) => a.urge) ?? quedan[0]
  const agua = total(dias!.hidratacion), obj = objetivo(hidraCfg)
  const dif = cubos[0] != null && cubos[1] != null ? cubos[0] - cubos[1] : null
  return (
    <>
      <div className="nl-anillo grande">
        <svg viewBox="0 0 200 200" role="img" aria-label={`${hechos} de ${apartados.length} apartados anotados hoy`}>
          <circle className="aro" cx="100" cy="100" r="84" />
          {hechos > 0 && <circle className="tramo t1" cx="100" cy="100" r="84" strokeDasharray={`${(hechos / apartados.length) * LARGO} ${LARGO}`} />}
        </svg>
        <div><strong>{hechos}</strong><span>de {apartados.length} anotados</span></div>
      </div>

      <nav className="nl-areas" aria-label="Apartados de hoy">
        {apartados.map((a) => (
          <Link key={a.id} to={'/' + a.to} className={(a.completo ? 'on' : '') + (a.urge ? ' urge' : '')} aria-label={`${a.nombre}: ${a.completo ? 'completo' : a.falta}`}>
            <i>{hayIcono(a.id) ? <Icono n={a.id} /> : null}<b aria-hidden="true">{a.completo ? '✓' : a.faltan}</b></i>
            <span>{CORTO[a.id] ?? a.nombre}</span>
          </Link>
        ))}
      </nav>

      <Bloque titulo="Lo siguiente" ayuda="El anillo cuenta los apartados de cada día que ya están completos. Cada círculo lleva a su pantalla: con ✓ está completo; con un número, es lo que le queda por anotar. «Lo siguiente» es lo primero pendiente, o lo que ya tocaba por la hora.">
        {sig ? (
          <div className="nl-siguiente">
            <div><strong>{sig.nombre}</strong><span className={'nl-sub' + (sig.urge ? ' urge' : '')}>{sig.falta}</span></div>
            <Link to={'/' + sig.to} className="nl-boton corto">Anotar</Link>
          </div>
        ) : <p className="nl-sub">✓ Todo anotado por hoy.</p>}
      </Bloque>

      <div className="nl-cifras enlaces">
        <Link to="/nutricion"><span>Agua</span><strong>{agua.toLocaleString('es-ES')}</strong><small>de {obj.toLocaleString('es-ES')} ml</small></Link>
        <Link to={'/sama/' + addDays(hoy, -1)}><span>Cubo de anoche</span><strong>{cubos[0] ?? '—'}</strong><small>{cubos[0] == null ? 'sin puntuar' : `de 30${dif == null ? '' : dif === 0 ? ' · igual que anteanoche' : ` · ${Math.abs(dif)} ${dif < 0 ? 'menos' : 'más'} que anteanoche`}`}</small></Link>
      </div>
    </>
  )
}
