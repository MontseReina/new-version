import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { addDays, fmtDate, todayStr, weekStart } from '../../lib/dates'
import { listDaily } from '../../store/repo'
import { useDaily } from '../../store/useDaily'
import { Bloque } from '../../components/Ayuda'
import { useCiclo } from '../ciclo/useCiclo'
import { useEpisodios } from '../ciclo/useEpisodios'
import { antesDeRegla, cicloAnterior, decidir, DIAS_SEMANA, diasDe, mediaSemana, numeroSemana, rachaDias, SUBIDA, totalCubo, trasAlgoNuevo, uno, type Decision, type Dias, type SamaDia, type SamaSemana } from './logica'

const OPCIONES: [NonNullable<Decision['que']>, string, string][] = [
  ['avanzar', 'Avanzar', 'Media igual o más baja y ningún episodio de más de un día.'],
  ['mantener', 'Mantener', `La media sube ${SUBIDA} puntos o menos, hubo un episodio tras algo nuevo o la regla está a 5 días o menos.`],
  ['retroceder', 'Retroceder', `La media sube más de ${SUBIDA} puntos, hay episodio 3 días seguidos o aparece un síntoma nuevo.`],
]

function SiNo({ v, label, poner }: { v?: boolean | null; label: string; poner: (v: boolean | null) => void }) {
  return (
    <div className="nl-pregunta">
      <span>{label}</span>
      <div className="nl-sino mini" role="group" aria-label={label}>
        {([[true, 'Sí'], [false, 'No']] as const).map(([x, l]) => <button type="button" key={l} className={v === x ? 'on' : ''} aria-pressed={v === x} onClick={() => poner(v === x ? null : x)}><span>{v === x ? '✓ ' : ''}{l}</span></button>)}
      </div>
    </div>
  )
}

/** Revisión del domingo: media del cubo, episodios, mañanas descansada y qué hago la semana siguiente. */
export function Semana({ date }: { date: string }) {
  const nav = useNavigate()
  const hoy = todayStr()
  const lunes = weekStart(date)
  const domingo = addDays(lunes, 6)
  const { value: s, set, state, retry } = useDaily<SamaSemana>('sama_semana', lunes)
  const [dias, setDias] = useState<Dias | null>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    let alive = true
    listDaily<SamaDia>('sama', addDays(hoy, -400), hoy).then((r) => { if (alive) { setDias(Object.fromEntries(r.map((x) => [x.day, x.value]))); setError(false) } }, () => alive && setError(true))
    return () => { alive = false }
  }, [hoy])
  const { modelo, mapa, cargando } = useCiclo()
  const ep = useEpisodios(addDays(domingo, -36), domingo)
  const conEp = useMemo(() => new Set(ep.lista.map((e) => e.dia)), [ep.lista])

  const ir = (n: number) => { const d = addDays(lunes, n); nav(`/sama/${d > hoy ? hoy : d}`) }
  const nSem = dias ? numeroSemana(dias, lunes) : null
  const m = mediaSemana(dias ?? {}, lunes)
  const antes = mediaSemana(dias ?? {}, addDays(lunes, -7))
  const deLaSemana = ep.lista.filter((e) => e.dia >= lunes)
  const mananas = diasDe(lunes).map((d) => dias?.[d]?.descansada).filter((x) => x != null)
  const corte = domingo > hoy ? hoy : domingo
  const dec = decidir({ media: m.media, noches: m.n, antes: antes.media, nochesAntes: antes.n, racha: rachaDias(conEp, lunes), sintomaNuevo: !!s.sintoma_nuevo, trasNuevo: trasAlgoNuevo(dias ?? {}, conEp, lunes), antesDeRegla: antesDeRegla(modelo, mapa, corte) })
  const cicloAntes = cicloAnterior(dias ?? {}, lunes, modelo)

  const dif = m.media != null && antes.media != null ? m.media - antes.media : null
  const propone = !!dias && !cargando ? dec.que : null

  return (
    <>
      <div className="nl-semana">
        <button type="button" aria-label="Semana anterior" onClick={() => ir(-7)}>‹</button>
        <div><strong>{fmtDate(lunes)} a {fmtDate(domingo)}</strong><span className="nl-sub">{nSem ? `Semana ${nSem}${nSem <= 12 ? ' de 12' : ''}` : 'Sin puntuar'}</span></div>
        <button type="button" aria-label="Semana siguiente" disabled={addDays(lunes, 7) > hoy} onClick={() => ir(7)}>›</button>
      </div>
      {error && <div className="notice small">No se han podido leer los datos. Revisa la conexión.</div>}
      {state === 'error' && <div className="notice small">No se ha podido guardar. Revisa la conexión. <button type="button" className="btn sm secondary" onClick={() => void retry()}>Reintentar</button></div>}

      <Bloque ayuda="La media suma el cubo de las noches puntuadas y la divide entre esas noches. Una noche sin confirmar no cuenta. Se compara con la semana anterior." cabecera={
        <div className="nl-media">
          <strong>{m.media != null ? uno(m.media) : '—'}</strong>
          <span className="nl-sub">media de la semana, sobre 30 · {m.n} de 7 noches</span>
          {dif != null && <span className="nl-dif">{Math.abs(dif) < .05 ? 'Igual que la semana anterior' : `${dif < 0 ? '▼' : '▲'} ${uno(Math.abs(dif))} ${dif < 0 ? 'menos' : 'más'} que la semana anterior`}</span>}
        </div>
      } />

      <Bloque titulo="Mi cubo cada noche">
        <div className="nl-barras">
          {diasDe(lunes).map((d, i) => {
            const t = totalCubo(dias?.[d])
            return <div key={d} role="img" aria-label={`${fmtDate(d)}: ${t == null ? 'sin puntuar' : `${t} de 30`}${conEp.has(d) ? ', con episodio' : ''}`}>
              <strong>{t ?? ''}</strong><i className={t == null ? 'vacio' : conEp.has(d) ? 'epi' : ''} style={{ height: t == null ? '2.5rem' : `${(t / 30) * 7.5 + .5}rem` }} /><span>{DIAS_SEMANA[i]}</span>
            </div>
          })}
        </div>
        <div className="nl-leyenda"><span><i className="epi" />día con episodio</span><span><i className="vacio" />sin puntuar</span></div>
      </Bloque>

      <div className="nl-cifras">
        <div><strong>{deLaSemana.length}</strong><span>{deLaSemana.length === 1 ? 'episodio' : 'episodios'}</span><small>{ep.lista.filter((e) => e.dia > addDays(corte, -30) && e.dia <= corte).length} en 30 días</small></div>
        <div><strong>{mananas.length ? `${mananas.filter(Boolean).length} de ${mananas.length}` : '—'}</strong><span>{mananas.length === 1 ? 'mañana descansada' : 'mañanas descansada'}</span></div>
      </div>

      <Bloque titulo="Qué hago la semana que viene" ayuda={`Avanzar: media igual o más baja y ningún episodio de más de un día. Mantener: la media sube ${SUBIDA} puntos o menos, hubo un episodio tras algo nuevo o la regla está a 5 días o menos. Retroceder: la media sube más de ${SUBIDA} puntos, hay episodio 3 días seguidos o aparece un síntoma nuevo. El corte de ${SUBIDA} puntos es una regla práctica, sin validar.`}>
        <SiNo v={s.sintoma_nuevo} label="¿Ha aparecido un síntoma nuevo?" poner={(v) => set({ sintoma_nuevo: v })} />
        <div className="nl-decision" role="group" aria-label="Propuesta de la app">
          {OPCIONES.map(([k, t]) => <span key={k} className={propone === k ? 'on' : ''}>{propone === k ? '✓ ' : ''}{t}</span>)}
        </div>
        <p className="nl-sub">{propone ? <>La app propone «{OPCIONES.find(([k]) => k === propone)?.[1]}»: {dec.porque} </> : dias && !cargando ? <>{dec.porque} </> : null}Es una orientación: lo que me ha pautado un médico no lo dejo sin hablarlo con él.</p>
        <SiNo v={s.sin_alimento} label="¿He dejado de comer algún alimento?" poner={(v) => set({ sin_alimento: v })} />
        {s.sin_alimento && <p className="notice small" style={{ marginBottom: 0 }}><strong>Lo hablo con mi nutricionista esta semana.</strong> Es mejor no sumar restricciones.</p>}
      </Bloque>

      {/* «Una frase del domingo» y el peso se retiran de esta hoja en la 0.57.0; la frase solo se enseña si ya estaba escrita. */}
      {!!s.frase && <Bloque titulo="Frase de esa semana"><p className="nl-sub">{s.frase}</p></Bloque>}

      <Bloque titulo="Frente al ciclo pasado" ayuda="Compara el cubo de esta semana con el de los mismos días del ciclo anterior (por ejemplo, días 8 a 14 con días 8 a 14). Los síntomas cambian según la fase: así una semana antes de la regla no parece peor de lo que es.">
        <div className="nl-cifras">
          <div><strong>{m.media != null ? uno(m.media) : '—'}</strong><span>esta semana</span></div>
          <div><strong>{cicloAntes.media != null ? uno(cicloAntes.media) : '—'}</strong><span>los mismos días, hace un ciclo</span>{cicloAntes.media != null && <small>{cicloAntes.n} de 7 noches puntuadas</small>}</div>
        </div>
        {cicloAntes.media == null && <p className="nl-sub">Saldrá cuando haya un ciclo entero puntuado.</p>}
      </Bloque>
    </>
  )
}
