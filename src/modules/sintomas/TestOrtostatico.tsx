import type { ReactNode } from 'react'
import { todayStr } from '../../lib/dates'
import type { RelojDia } from '../reloj/tipos'
import { SESIONES_TEST, caidaHO, etiquetaMomento, resultadoTest, type LecturaTest, type ResultadoTest, type SesionTest, type SintDia, type TestPie } from './logica'
import { Ico } from '../../components/Icono'

const conSigno = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0')
/** Caída de tensión como cambio: una caída de 6 se enseña «−6»; una subida, «+4». */
const cambio = (caida: number | null) => (caida == null ? '—' : conSigno(-caida))

type Nivel = 'ok' | 'aviso' | 'nada'
export function Linea({ nivel, children }: { nivel: Nivel; children: ReactNode }) {
  return (
    <div className={'test-res test-res-' + nivel}>
      <span className="test-res-marca" aria-hidden="true">{nivel === 'ok' ? '✓' : nivel === 'aviso' ? '!' : '·'}</span>
      <span>{children}</span>
    </div>
  )
}

/** Gráfica del test: FC (con el pulso del reloj) o tensión alta por minuto de pie. */
function Grafica({ r, vista }: { r: ResultadoTest; vista: 'pots' | 'hipotension' }) {
  const W = 320, H = 140, L = 30, R = 8, T = 14, B = 22
  const ls = r.lecturas.filter((l) => (vista === 'pots' ? l.fc != null : l.pas != null && l.de !== 'reloj'))
  if (ls.length < 2) return null
  const xMax = Math.max(11, ...ls.map((l) => l.min + 0.5))
  const X = (m: number) => L + ((m + 2) / (xMax + 2)) * (W - L - R)
  const vals = ls.map((l) => (vista === 'pots' ? l.fc! : l.pas!))
  const base = vista === 'pots' ? r.basal?.fc : r.basal?.pas
  const umbral = base == null ? null : vista === 'pots' ? base + 30 : base - 20
  const extra = vista === 'hipotension' ? [90] : []
  const lo = Math.min(...vals, ...(umbral != null ? [umbral] : []), ...extra) - 6
  const hi = Math.max(...vals, ...(umbral != null ? [umbral] : []), ...extra) + 6
  const Y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B)
  const reloj = ls.filter((l) => l.de === 'reloj')
  const tomas = ls.filter((l) => l.de !== 'reloj')
  const linea = (xs: LecturaTest[]) => xs.map((l) => `${X(l.min).toFixed(1)},${Y(vista === 'pots' ? l.fc! : l.pas!).toFixed(1)}`).join(' ')
  const sentada = r.sentada?.min
  const etiqueta = vista === 'pots' ? 'Frecuencia cardíaca del test' : 'Tensión alta del test'
  return (
    <figure className="test-graf">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${etiqueta}: ${tomas.map((l) => `${l.etiqueta} ${vista === 'pots' ? l.fc : l.pas}`).join(', ')}`}>
        <rect x={X(0)} y={T} width={X(Math.min(sentada ?? 10, 10)) - X(0)} height={H - T - B} className="test-graf-pie" />
        {vista === 'hipotension' && <rect x={X(0)} y={T} width={X(3) - X(0)} height={H - T - B} className="test-graf-3" />}
        {base != null && <><line x1={L} x2={W - R} y1={Y(base)} y2={Y(base)} className="test-graf-base" /><text x={W - R} y={Y(base) - 3} textAnchor="end" className="test-graf-txt">basal {base}</text></>}
        {umbral != null && <><line x1={L} x2={W - R} y1={Y(umbral)} y2={Y(umbral)} className="test-graf-umbral" /><text x={L + 2} y={Y(umbral) - 3} className="test-graf-txt umbral">{vista === 'pots' ? `basal +30 = ${umbral}` : `basal −20 = ${umbral}`}</text></>}
        {vista === 'hipotension' && <><line x1={L} x2={W - R} y1={Y(90)} y2={Y(90)} className="test-graf-90" /><text x={W - R} y={Y(90) + 11} textAnchor="end" className="test-graf-txt rojo">90</text></>}
        {sentada != null && <><line x1={X(sentada)} x2={X(sentada)} y1={T} y2={H - B} className="test-graf-sentada" /><text x={X(sentada) + 3} y={T + 10} className="test-graf-txt rojo">me senté</text></>}
        {reloj.length > 1 && <polyline points={linea(reloj)} className="test-graf-reloj" />}
        {tomas.length > 1 && <polyline points={linea(tomas)} className="test-graf-tomas" />}
        {tomas.map((l, k) => <circle key={k} cx={X(l.min)} cy={Y(vista === 'pots' ? l.fc! : l.pas!)} r="2.8" className="test-graf-punto" />)}
        {[[-1, 'tumb.'], [1, '1′'], [3, '3′'], [5, '5′'], [10, '10′']].map(([m, t]) => <text key={t} x={X(m as number)} y={H - 6} textAnchor="middle" className="test-graf-txt">{t}</text>)}
      </svg>
      <figcaption className="small muted">{vista === 'pots' ? 'Puntos: tus tomas · línea fina: pulso del reloj · fondo: de pie.' : 'Puntos: tus tomas · zona más oscura: los 3 primeros minutos.'}</figcaption>
    </figure>
  )
}

/**
 * Test de pie (desde la 0.26.0). En la hoja POTS (desde la 0.27.0 sin «Antes del test» ni «Me he sentado / tumbado»: la postura va en cada toma): la tabla y la gráfica
 * de la frecuencia cardíaca y el resultado (subida de FC). En la hoja Hipotensión: la tabla y la gráfica de la tensión y el resultado
 * (caída en los 3 primeros minutos y después). Las tomas se anotan en las mediciones fijas «Al levantarme» y «Poslevantarme».
 */
export function TestOrtostatico({ d, set, date, reloj, vista, sesion = 'manana' }: { d: SintDia; set: (patch: SintDia) => void; date: string; reloj: RelojDia | null; vista: 'pots' | 'hipotension'; sesion?: SesionTest }) {
  const S = SESIONES_TEST[sesion]
  const tarde = sesion === 'tarde'
  const lTumb = etiquetaMomento(S.tumbada), lPie = etiquetaMomento(S.dePie)
  const tp: TestPie = d[S.campo] ?? {}
  const poner = (patch: Partial<TestPie>) => set({ [S.campo]: { ...tp, ...patch } })
  const r = resultadoTest(d, reloj?.fc_puntos ?? [], sesion)
  const hoy = date === todayStr()
  const sen = tp.sentada
  const tomas = r.lecturas.filter((l) => l.de !== 'reloj')
  const b = r.basal
  const ho = caidaHO(r.caida3) || caidaHO(r.caidaTarde) || (r.pasMin != null && r.pasMin < 90)
  const hayTest = !!b || tomas.length > 0

  return (
    <div className="card sint-grupo test-orto">
      {vista === 'pots' ? (
        <>
          <h3 style={{ margin: 0 }}><Ico n={tarde ? 'atardecer' : 'de_pie'} /> {tarde ? 'POTS · test de pie de la tarde' : 'POTS · frecuencia cardíaca de pie'}</h3>
          <p className="muted small" style={{ margin: '.2rem 0 .5rem' }}>{tarde
            ? 'Igual que el de la mañana: túmbate al menos 5 minutos antes de la toma tumbada («Tarde · tumbada») y luego, la toma del minuto 1 sentada y las de los 3, 5 y 10 minutos de pie, quieta («Tarde · de pie»). Mejor lejos de las comidas (2 horas después): después de comer la tensión baja por sí sola. Sus tensiones salen también en la hoja Hipotensión, debajo de las de la mañana.'
            : 'Tumbada al menos 5 minutos («Al levantarme»). Luego, en «Poslevantarme», la toma del minuto 1 sentada y las de los 3, 5 y 10 minutos de pie, quieta. La toma sentada se enseña, pero no cuenta como «de pie» en el resultado. Con el mismo test se rellena la hoja Hipotensión: no hay que repetirlo.'}</p>

          {sen && <p className="small muted" style={{ margin: '0 0 .4rem' }}>Test cortado en el minuto {sen.min} ({sen.hora}). <button type="button" className="linkbtn small" onClick={() => poner({ sentada: null })}>Deshacer</button></p>}
        </>
      ) : (
        <>
          <h3 style={{ margin: 0 }}><Ico n="baja" /> Hipotensión · test de pie {S.nombre}</h3>
          <p className="muted small" style={{ margin: '.2rem 0 .5rem' }}>Usa las tensiones del mismo test de pie {S.nombre} (hoja POTS). Clásica: en los 3 primeros minutos. Tardía: pasados los 3 minutos.</p>
          <div className="medida-eje small"><b>Al ponerte de pie, en los primeros segundos</b></div>
          <p className="small" style={{ margin: '.1rem 0 .3rem' }}>¿Te mareaste al incorporarte y se te pasó en menos de 1 minuto?</p>
          <div className="chips" role="group" aria-label="Mareo al incorporarme">
            {([[true, 'Sí'], [false, 'No']] as const).map(([v, l]) => <button type="button" key={l} className={'chip ' + (tp.mareo_inicial === v ? 'on' : '')} aria-pressed={tp.mareo_inicial === v} onClick={() => poner({ mareo_inicial: tp.mareo_inicial === v ? null : v })}>{l}</button>)}
          </div>
          <p className="small muted" style={{ margin: '.3rem 0 .5rem' }}>Orienta a hipotensión ortostática inicial. Es demasiado rápida para el tensiómetro: queda como síntoma para tu médico.</p>
        </>
      )}

      {hayTest ? (
        <>
          <table className="test-tabla small">
            <thead>
              <tr><th>Momento</th>{vista === 'pots' ? <><th>FC</th><th>ΔFC</th></> : <><th>TA</th><th>ΔTA</th></>}<th>Notaba</th></tr>
            </thead>
            <tbody>
              {tomas.map((l, k) => {
                const dFc = l.fc != null && b?.fc != null && l.min > -1 ? l.fc - b.fc : null
                const alto = vista === 'pots' && dFc != null && dFc >= 30 && l.de !== 'sentada' && !l.noDePie
                const dP = l.pas != null && b?.pas != null && l.min > -1 ? l.pas - b.pas : null
                const dD = l.pad != null && b?.pad != null && l.min > -1 ? l.pad - b.pad : null
                const bajo = vista === 'hipotension' && l.de !== 'sentada' && !l.noDePie && ((dP != null && dP <= -20) || (dD != null && dD <= -10) || (l.pas != null && l.pas < 90 && l.min > -1))
                return (
                  <tr key={k} className={(alto || bajo ? 'alto' : '') + (l.de === 'sentada' ? ' sentada' : '')}>
                    <th scope="row">{l.etiqueta}{vista === 'hipotension' && l.min > 0 && l.de !== 'sentada' && !l.noDePie && <span className="muted"> · {l.min <= 3 ? 'clásica' : 'tardía'}</span>}</th>
                    {vista === 'pots'
                      ? <><td>{l.fc ?? '—'}</td><td>{dFc != null ? conSigno(dFc) : '—'}</td></>
                      : <><td>{l.pas != null || l.pad != null ? `${l.pas ?? '—'}/${l.pad ?? '—'}` : '—'}</td><td>{dP != null || dD != null ? `${dP != null ? conSigno(dP) : '—'}/${dD != null ? conSigno(dD) : '—'}` : '—'}</td></>}
                    <td>{(l.sintomas ?? []).join(', ') || '—'}</td>
                  </tr>
                )
              })}
              {sen && <tr className="sentada"><th scope="row">Me senté</th><td colSpan={3} className="muted">minuto {sen.min} · {sen.hora}{r.fcMax != null && vista === 'pots' ? ` · FC de pie máxima ${r.fcMax}` : ''}</td></tr>}
            </tbody>
          </table>
          <Grafica r={r} vista={vista} />
          <div className="test-resultado">
            <h4 style={{ margin: '0 0 .4rem' }}>Resultado de este test</h4>
            {!b && <Linea nivel="nada">Falta la toma tumbada («{lTumb}»): sin ella no se puede calcular {vista === 'pots' ? 'la subida' : 'la caída'}.</Linea>}
            {vista === 'pots' && b && <>
              {r.dFc == null ? <Linea nivel="nada">Faltan tomas de pie con frecuencia cardíaca.</Linea>
                : r.dFc >= 30 ? <Linea nivel="aviso"><b>Subida de FC de {conSigno(r.dFc)} lpm</b>{r.n30 >= 2 ? `, sostenida (${r.n30} lecturas de pie a +30 o más).` : ', pero solo en una lectura: no se puede decir que sea sostenida.'}</Linea>
                : <Linea nivel="ok"><b>Subida de FC de {conSigno(r.dFc)} lpm</b>: no llega a +30.</Linea>}
              <Linea nivel={ho ? 'aviso' : 'ok'}>{ho ? <><b>Hay hipotensión</b> en este test (mira la hoja Hipotensión). Con hipotensión no se habla de POTS.</> : <><b>Sin hipotensión</b> en este test (necesario para hablar de POTS).</>}</Linea>
              {r.fcMax != null && <Linea nivel={r.fcMax >= 120 ? 'aviso' : 'nada'}><b>FC de pie máxima {r.fcMax}</b>{r.fcMax >= 120 ? ' (120 o más).' : ' (no llega a 120).'}</Linea>}
            </>}
            {vista === 'hipotension' && b && <>
              <Linea nivel={caidaHO(r.caida3) ? 'aviso' : r.caida3.pas == null && r.caida3.pad == null ? 'nada' : 'ok'}><b>Clásica (≤3′):</b> {r.caida3.pas == null && r.caida3.pad == null ? 'faltan las tomas del minuto 1 o 3.' : `${cambio(r.caida3.pas)}/${cambio(r.caida3.pad)} mmHg${caidaHO(r.caida3) ? ': llega a −20/−10.' : ': no llega a −20/−10.'}`}</Linea>
              <Linea nivel={caidaHO(r.caidaTarde) ? 'aviso' : r.caidaTarde.pas == null && r.caidaTarde.pad == null ? 'nada' : 'ok'}><b>Tardía (&gt;3′):</b> {r.caidaTarde.pas == null && r.caidaTarde.pad == null ? 'faltan las tomas del minuto 5 o 10.' : `${cambio(r.caidaTarde.pas)}/${cambio(r.caidaTarde.pad)} mmHg${caidaHO(r.caidaTarde) ? ': llega a −20/−10.' : ': no llega a −20/−10.'}`}</Linea>
              {r.pasMin != null && <Linea nivel={r.pasMin < 90 ? 'aviso' : 'ok'}><b>Tensión alta de pie por debajo de 90:</b> {r.pasMin < 90 ? `sí (mínima ${r.pasMin}).` : `no (mínima ${r.pasMin}).`}</Linea>}
              {tp.mareo_inicial && <Linea nivel="aviso"><b>Mareo al incorporarte</b> que se pasa en menos de 1 minuto.</Linea>}
            </>}
            {sen && <Linea nivel="aviso"><b>Test cortado en el minuto {sen.min}</b>{(sen.motivo ?? []).length ? ` (${sen.motivo!.join(', ').toLowerCase()})` : ''}. Un test cortado por síntomas también es información para tu médico.</Linea>}
                        <p className="small muted" style={{ margin: '.4rem 0 0' }}>{vista === 'pots'
              ? 'Patrón a valorar por tu médico, no un diagnóstico. Criterio de POTS (consenso HRS 2015 y NIH 2019): subida de FC de 30 lpm o más en los 10 minutos de pie, sostenida, sin hipotensión ortostática y con síntomas desde hace 6 meses o más. Un test solo no basta: cuenta cuántos días se repite.'
              : 'Patrón a valorar por tu médico, no un diagnóstico. Criterio (guía ESC 2018 de síncope, consenso HRS 2015): caída de 20 mmHg o más de la alta o de 10 o más de la baja, o tensión alta por debajo de 90 que reproduce los síntomas.'}</p>
          </div>
        </>
      ) : (
        <p className="small muted" style={{ margin: '.6rem 0 0' }}>{hoy ? `Aún no hay tomas del test ${S.nombre} de hoy. Anótalas abajo, en «${lTumb}» y «${lPie}».` : `Sin test de pie ${S.nombre} este día.`}</p>
      )}
    </div>
  )
}
