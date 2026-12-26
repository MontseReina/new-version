import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { addDays, fmtDate, todayStr, weekStart } from '../../lib/dates'
import { listAllEntries, listDaily } from '../../store/repo'
import { useDaily } from '../../store/useDaily'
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
    <div className="row between sama-pregunta">
      <span>{label}</span>
      <div className="seg sama-sino" role="group" aria-label={label}>
        {([[true, 'Sí'], [false, 'No']] as const).map(([x, l]) => <button type="button" key={l} className={v === x ? 'on' : ''} aria-pressed={v === x} onClick={() => poner(v === x ? null : x)}>{l}</button>)}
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
  const [pesos, setPesos] = useState<{ dia: string; kg: number }[]>([])
  useEffect(() => {
    let alive = true
    listDaily<SamaDia>('sama', addDays(hoy, -400), hoy).then((r) => { if (alive) { setDias(Object.fromEntries(r.map((x) => [x.day, x.value]))); setError(false) } }, () => alive && setError(true))
    listAllEntries('peso').then((r) => alive && setPesos(r.flatMap((e) => (typeof e.value.kg === 'number' ? [{ dia: e.day, kg: e.value.kg }] : []))), () => {})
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
  const peso = pesos.filter((p) => p.dia >= lunes && p.dia <= domingo).sort((a, b) => b.dia.localeCompare(a.dia))[0]

  return (
    <>
      <div className="row between" style={{ marginBottom: '.6rem' }}>
        <button type="button" className="btn sm ghost" aria-label="Semana anterior" onClick={() => ir(-7)}>‹</button>
        <div style={{ textAlign: 'center' }}><strong>{fmtDate(lunes)} a {fmtDate(domingo)}</strong><div className="muted small">{nSem ? `Semana ${nSem}${nSem <= 12 ? ' de 12' : ''}` : 'Sin puntuar'}</div></div>
        <button type="button" className="btn sm ghost" aria-label="Semana siguiente" disabled={addDays(lunes, 7) > hoy} onClick={() => ir(7)}>›</button>
      </div>
      {error && <div className="notice small">No se han podido leer los datos. Revisa la conexión.</div>}
      {state === 'error' && <div className="notice small">No se ha podido guardar. Revisa la conexión. <button type="button" className="btn sm secondary" onClick={() => void retry()}>Reintentar</button></div>}

      <div className="card sint-grupo">
        <h3>Mi cubo cada noche</h3>
        <div className="sama-barras">
          {diasDe(lunes).map((d, i) => {
            const t = totalCubo(dias?.[d])
            return <div key={d} role="img" aria-label={`${fmtDate(d)}: ${t == null ? 'sin puntuar' : `${t} de 30`}${conEp.has(d) ? ', con episodio' : ''}`}>
              <strong>{t ?? '–'}</strong><i className={conEp.has(d) ? 'epi' : ''} style={{ height: `${((t ?? 0) / 30) * 8 + (t == null ? 0 : .2)}rem` }} /><span className={conEp.has(d) ? 'epi' : ''}>{DIAS_SEMANA[i]}</span>
            </div>
          })}
        </div>
        <p className="muted small" style={{ marginBottom: 0 }}><i className="sama-punto epi" /> Día con episodio en Disautonomía</p>
      </div>

      <div className="card accent sama-tres">
        <div className="sama-dato"><span className="muted small">Media</span><strong>{m.media != null ? uno(m.media) : '—'}</strong><span className="muted small">{antes.media != null ? `Antes ${uno(antes.media)}` : `${m.n} de 7 noches`}</span></div>
        <div className="sama-dato"><span className="muted small">Episodios</span><strong>{deLaSemana.length}</strong><span className="muted small">{ep.lista.filter((e) => e.dia > addDays(corte, -30) && e.dia <= corte).length} en 30 días</span></div>
        <div className="sama-dato"><span className="muted small">Descansada</span><strong>{mananas.length ? mananas.filter(Boolean).length : '—'}</strong><span className="muted small">{mananas.length ? `de ${mananas.length} ${mananas.length === 1 ? 'mañana' : 'mañanas'}` : 'sin marcar'}</span></div>
      </div>

      <div className="card sint-grupo">
        <h3>Qué hago la semana que viene</h3>
        <SiNo v={s.sintoma_nuevo} label="¿Ha aparecido un síntoma nuevo?" poner={(v) => set({ sintoma_nuevo: v })} />
        {dias && !cargando && !dec.que && <p className="notice small">{dec.porque}</p>}
        {OPCIONES.map(([k, t, txt]) => {
          const on = !!dias && !cargando && dec.que === k
          return <div key={k} className={'sama-decision' + (on ? ' on' : '')}><div className="row between"><strong>{t}</strong>{on && <strong className="small">{domingo < hoy ? 'Esa semana' : 'Esta semana'}</strong>}</div><span className="small">{on ? dec.porque : txt}</span></div>
        })}
        <p className="muted small" style={{ marginBottom: 0 }}>Es una orientación: el corte de {SUBIDA} puntos es una regla práctica, sin validar. Lo que me ha pautado un médico no lo dejo sin hablarlo con él.</p>
      </div>

      <div className="card sint-grupo">
        <h3>Peso y comida</h3>
        <div className="row between"><span>Peso de la semana</span><strong>{peso ? `${peso.kg.toLocaleString('es-ES')} kg` : 'Sin pesada'}</strong></div>
        <SiNo v={s.sin_alimento} label="¿He dejado de comer algún alimento?" poner={(v) => set({ sin_alimento: v })} />
        {s.sin_alimento && <p className="notice small" style={{ marginBottom: 0 }}><strong>Lo hablo con mi nutricionista esta semana.</strong> Es mejor no sumar restricciones.</p>}
      </div>

      <div className="card sint-grupo">
        <label className="field"><span>Una frase del domingo</span>
          <textarea rows={3} placeholder="Qué cambió y qué dejé" value={s.frase ?? ''} disabled={state === 'cargando'} onChange={(e) => set({ frase: e.target.value || null })} /></label>
        <span className="muted small">{state === 'guardando' ? 'Guardando…' : 'Se guarda solo.'}</span>
      </div>

      <div className="card sint-grupo">
        <h3>Los mismos días del ciclo anterior</h3>
        <div className="grid2">
          <div><span className="muted small">Ciclo anterior</span><br /><strong className="ej-num">{cicloAntes.media != null ? uno(cicloAntes.media) : '—'}</strong></div>
          <div><span className="muted small">Este ciclo</span><br /><strong className="ej-num">{m.media != null ? uno(m.media) : '—'}</strong></div>
        </div>
        <p className="muted small" style={{ marginBottom: 0 }}>{cicloAntes.media != null ? `Con ${cicloAntes.n} de 7 noches puntuadas entonces. ` : 'Saldrá cuando haya un ciclo entero puntuado. '}Así los días antes de la regla no engañan.</p>
      </div>
    </>
  )
}
