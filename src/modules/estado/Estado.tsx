import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useSettings } from '../../store/useSettings'
import Calendario from '../calendario/Calendario'
import { ListaPendientes } from '../pendientes/Pendientes'
import { Fichas, PorIniciar } from './Fichas'
import { GRUPO_INICIAR, sinEmpezar, type EstadoCfg } from './logica'

/** Orden fijo de lo pendiente (0.63.0): pruebas, visitas y tratamientos por iniciar; después sus otros grupos y, al final, «Otros pendientes». */
const PRIMERO = ['Pruebas complementarias', 'Visitas médicas pendientes', GRUPO_INICIAR]

export type Pestana = 'pendiente' | 'diagnosticos' | 'hago'
const PESTANAS: [Pestana, string, string][] = [['pendiente', 'Pendiente', '/estado'], ['diagnosticos', 'Diagnósticos', '/estado/diagnosticos'], ['hago', 'Qué hago', '/estado/hago']]

/** Mi estado: lo pendiente y el calendario (antes en Inicio), los diagnósticos y lo que está haciendo. */
export default function Estado({ ver = 'pendiente' }: { ver?: Pestana }) {
  const [cfg] = useSettings<EstadoCfg>('estado')
  const loc = useLocation()
  const cal = useRef<HTMLDivElement>(null)
  // Desde el calendario de arriba (o al volver de Google) se baja hasta el calendario.
  const alCalendario = (loc.state as { calendario?: boolean } | null)?.calendario || loc.search.includes('google=')
  useEffect(() => {
    if (ver !== 'pendiente' || !alCalendario || !cfg) return
    const t = window.setTimeout(() => cal.current?.scrollIntoView({ block: 'start' }), 250)
    return () => window.clearTimeout(t)
  }, [loc.key, ver, alCalendario, !cfg])
  return (
    <div>
      <h1>Mi estado</h1>
      <nav className="hojas est-pestanas" aria-label="Apartados de Mi estado">
        {PESTANAS.map(([k, t, to]) => <Link key={k} to={to} className={'hoja' + (k === ver ? ' on' : '')} aria-current={k === ver ? 'page' : undefined}>{t}</Link>)}
      </nav>
      {!cfg ? <p className="muted">Cargando…</p> : ver === 'diagnosticos' ? <Fichas key="dx" l="diagnosticos" cfg={cfg} /> : ver === 'hago' ? <Fichas key="hago" l="pautas" cfg={cfg} /> : (
        <>
          {/* Primero el calendario; después lo pendiente, en un solo recuadro. Las cifras (peso, IMC, tensión y pulso) y
              «Próximas citas» se retiran en la 0.63.0; «Por confirmar» tampoco se enseña (sus datos siguen guardados). */}
          <div ref={cal} className="est-cal">
            <Calendario dentro medio={
              <ListaPendientes orden={[...PRIMERO, ...(cfg.grupos_pendientes ?? []).filter((g) => !PRIMERO.includes(g))]}
                extra={{ grupo: GRUPO_INICIAR, contenido: <PorIniciar cfg={cfg} />, n: (cfg.pautas ?? []).filter(sinEmpezar).length }} />
            } />
          </div>
        </>
      )}
    </div>
  )
}
