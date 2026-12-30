import { Explica } from '../../components/Ayuda'
import { useEffect, useState } from 'react'
import { MiniChart } from '../../components/MiniChart'
import { Field } from '../../components/ui'
import { fmtDate, nowHM, todayStr } from '../../lib/dates'
import { listAllEntries, removeEntry, saveEntry } from '../../store/repo'
import type { Entry } from '../../store/types'
import { useSettings } from '../../store/useSettings'
import { FRANJAS, lecturaDe, type Franja } from './lecturaPeso'

/** Una pesada: el peso y lo que enseña la báscula de bioimpedancia (0.53.0: la OMRON BF511 da IMC,
 *  grasa en %, músculo esquelético en % y nivel de grasa visceral; no da músculo en kg, hueso ni agua).
 *  Cada una es un registro suelto del módulo `peso`. Las pesadas antiguas conservan sus medidas. */
export interface Pesada {
  id?: string
  dia: string
  hora?: string | null
  kg?: number | null
  imc?: number | null
  grasa_pct?: number | null
  musculo_pct?: number | null
  visceral?: number | null
  /** Medidas de antes de la 0.53.0: ya no se piden, pero se siguen leyendo si alguna pesada las tiene. */
  musculo_kg?: number | null
  hueso_kg?: number | null
  agua_pct?: number | null
  /** Lo que pudo influir esa semana (0.54.0): ids de `FACTORES`. Lo demás se escribe en `notas`. */
  factores?: string[] | null
  notas?: string | null
}
type Medida = 'kg' | 'imc' | 'grasa_pct' | 'musculo_pct' | 'visceral' | 'musculo_kg' | 'hueso_kg' | 'agua_pct'
interface DefMedida { k: Medida; campo: string; titulo: string; unidad: string; paso?: number; max?: number; ayuda?: string; antigua?: boolean }
/** En el orden en que las va enseñando la báscula, con la palabra que sale en su pantalla. */
const MEDIDAS: DefMedida[] = [
  { k: 'kg', campo: 'Peso (kg)', titulo: 'Peso', unidad: 'kg' },
  { k: 'imc', campo: 'IMC · en la báscula «BMI»', titulo: 'IMC', unidad: '' },
  { k: 'grasa_pct', campo: 'Grasa corporal (%) · «FAT»', titulo: 'Grasa corporal', unidad: '%' },
  { k: 'musculo_pct', campo: 'Músculo esquelético (%) · «MUSCLE»', titulo: 'Músculo esquelético', unidad: '%' },
  { k: 'visceral', campo: 'Grasa visceral (nivel) · «V.FAT»', titulo: 'Grasa visceral', unidad: 'nivel', paso: 1, max: 30, ayuda: 'Nivel de 1 a 30, sin decimales.' },
  { k: 'musculo_kg', campo: 'Masa muscular (kg)', titulo: 'Músculo', unidad: 'kg', antigua: true },
  { k: 'hueso_kg', campo: 'Hueso (kg)', titulo: 'Hueso', unidad: 'kg', antigua: true },
  { k: 'agua_pct', campo: 'Agua corporal (%)', titulo: 'Agua corporal', unidad: '%', antigua: true },
]
const PEDIDAS = MEDIDAS.filter((m) => !m.antigua)
/** Cosas de la semana que pueden mover el peso o la composición, para marcarlas con un toque. Genéricas. */
export const FACTORES: { id: string; nombre: string }[] = [
  { id: 'enfermedad', nombre: 'Gripe o infección' },
  { id: 'come_menos', nombre: 'He comido menos' },
  { id: 'sin_batido', nombre: 'Sin batido hiperproteico' },
  { id: 'nauseas', nombre: 'Náuseas' },
  { id: 'diarrea', nombre: 'Diarrea o vómitos' },
  { id: 'estres', nombre: 'Estrés' },
  { id: 'sueno', nombre: 'He dormido mal' },
  { id: 'regla', nombre: 'Regla' },
  { id: 'liquidos', nombre: 'Menos líquidos' },
  { id: 'reposo', nombre: 'Reposo o cama' },
  { id: 'ejercicio', nombre: 'Más ejercicio' },
  { id: 'rutina', nombre: 'Viaje o cambio de rutina' },
]
const nombreFactor = (id: string) => FACTORES.find((f) => f.id === id)?.nombre ?? id
/** Lo apuntado en una pesada como texto corto: factores marcados y nota. Vacío si no hay nada. */
const influyo = (x: Pesada) => [...(x.factores ?? []).map(nombreFactor), ...(x.notas ? [x.notas] : [])].join(', ')
/** Lectura del nivel de grasa visceral según el manual de la báscula (OMRON): 1-9 normal, 10-14 alto, 15-30 muy alto. */
export const lecturaVisceral = (n: number) => (n <= 9 ? 'normal' : n <= 14 ? 'alto' : 'muy alto')
const valor = (m: DefMedida, v: number) => (m.k === 'visceral' ? `${v} (${lecturaVisceral(v)})` : m.unidad ? `${v} ${m.unidad}` : `${v}`)
const MODULO = 'peso'
const deFila = (e: Entry): Pesada => ({ id: e.id, dia: e.day, notas: e.note, ...(e.value as Partial<Pesada>) })
const corta = (dia: string) => fmtDate(dia).replace(/^\S+,\s*/, '')
const nueva = (): Pesada => ({ dia: todayStr(), hora: nowHM() })

/** Peso y composición corporal, como en Huma: última pesada, formulario, un gráfico por medida y la lista plegada. */
export function Peso() {
  const [filas, setFilas] = useState<Pesada[] | null>(null)
  const [error, setError] = useState(false)
  const [w, setW] = useState<Pesada>(nueva)
  const [abierto, setAbierto] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [borrar, setBorrar] = useState<string | null>(null)
  // Franja de edad para leer grasa y músculo con las tablas de la báscula; se guarda en los ajustes.
  const [cfg, setCfg] = useSettings<{ franja?: Franja }>('peso')
  const franja = cfg?.franja ?? null

  const leer = () => listAllEntries(MODULO).then((r) => { setFilas(r.map(deFila)); setError(false) }, () => setError(true))
  useEffect(() => { void leer() }, [])

  // De la más reciente a la más antigua.
  const pesadas = [...(filas ?? [])].sort((a, b) => (b.dia + (b.hora ?? '')).localeCompare(a.dia + (a.hora ?? '')))
  const ultima = pesadas[0]
  const asc = [...pesadas].reverse()
  const serie = (k: Medida) => asc.filter((x) => x[k] != null).map((x) => ({ x: corta(x.dia), y: x[k]!, mark: influyo(x) || undefined }))
  const lectura = (k: Medida) => lecturaDe(k, asc.filter((x) => x[k] != null).map((x) => ({ fecha: corta(x.dia), v: x[k]! })), franja, ultima?.imc ?? null)
  const detalle = (x: Pesada) => MEDIDAS.slice(1).filter((m) => x[m.k] != null).map((m) => `${m.k === 'imc' ? m.titulo : m.titulo.toLowerCase()} ${valor(m, x[m.k]!)}`)
  // Las medidas antiguas solo se dibujan si alguna pesada las tiene.
  const graficos = MEDIDAS.filter((m) => !m.antigua || pesadas.some((x) => x[m.k] != null))
  const hayAlgo = PEDIDAS.some((m) => w[m.k] != null) || (w.factores ?? []).length > 0
  // Lo que pudo influir va aparte, debajo de los gráficos (0.54.1), para no alargar la lectura de cada medida:
  // una fila por pesada con algo apuntado, con el cambio de peso frente a la pesada anterior que tiene peso.
  const influencias = asc.flatMap((x, i) => {
    if (!influyo(x)) return []
    const ant = x.kg == null ? undefined : asc.slice(0, i).reverse().find((y) => y.kg != null)
    const dif = ant ? x.kg! - ant.kg! : null
    const cambio = dif == null ? (x.kg == null ? 'sin peso' : null) : Math.abs(dif) < 0.05 ? 'igual que la anterior' : `${dif > 0 ? 'sube' : 'baja'} ${Math.abs(dif).toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} kg`
    return [{ id: x.id, fecha: corta(x.dia), cambio, factores: (x.factores ?? []).map(nombreFactor), nota: x.notas }]
  }).reverse()
  const conFactor = (id: string) => { const f = w.factores ?? []; setW({ ...w, factores: f.includes(id) ? f.filter((y) => y !== id) : [...f, id] }) }

  const guardar = async () => {
    setGuardando(true)
    try {
      const { dia, notas, id, ...valor } = w
      await saveEntry({ ...(id ? { id } : {}), module: MODULO, day: dia, note: notas || null, value: valor })
      setW(nueva()); setAbierto(false); await leer()
    } catch { setError(true) }
    setGuardando(false)
  }
  const quitar = async (id: string) => {
    try { await removeEntry(id); setBorrar(null); await leer() } catch { setError(true) }
  }

  return (
    <div>
      {error && <div className="notice small">No se ha podido leer o guardar. Revisa la conexión.</div>}
      {ultima && (
        <p className="small">Última: {ultima.kg != null && <strong>{ultima.kg} kg</strong>}{ultima.kg != null && ' · '}{fmtDate(ultima.dia)}{ultima.hora ? `, ${ultima.hora}` : ''}{detalle(ultima).map((t) => ' · ' + t)}</p>
      )}
      {abierto ? (
        <div className="card tight">
          <div className="grid2">
            <Field label="Fecha y hora">
              <input type="datetime-local" max={todayStr() + 'T23:59'} value={`${w.dia}T${w.hora || '00:00'}`}
                onChange={(e) => { const [d, h] = e.target.value.split('T'); if (d) setW({ ...w, dia: d, hora: h || null }) }} />
            </Field>
            {PEDIDAS.map((m) => (
              <Field key={m.k} label={m.campo} hint={m.k === 'visceral' ? (w.visceral != null && w.visceral >= 1 ? `Nivel ${lecturaVisceral(w.visceral)} según la báscula. ` : '') + m.ayuda : undefined}>
                <input type="number" inputMode={m.paso === 1 ? 'numeric' : 'decimal'} step={m.paso ?? 0.1} min={0} max={m.max} value={w[m.k] ?? ''} onChange={(e) => setW({ ...w, [m.k]: e.target.value === '' ? null : Number(e.target.value) })} />
              </Field>
            ))}
          </div>
          <div className="field">
            <span>¿Algo que haya podido influir esta semana?</span>
            <div className="row factores">
              {FACTORES.map((f) => { const on = (w.factores ?? []).includes(f.id); return <button key={f.id} type="button" className={'chip' + (on ? ' on' : '')} aria-pressed={on} onClick={() => conFactor(f.id)}>{f.nombre}</button> })}
            </div>
          </div>
          <Field label="Otra cosa o más detalle"><input type="text" value={w.notas ?? ''} onChange={(e) => setW({ ...w, notas: e.target.value })} /></Field>
          <div className="row">
            <button type="button" className="btn sm" disabled={!hayAlgo || guardando} onClick={() => void guardar()}>{guardando ? 'Guardando…' : w.id ? 'Guardar cambios' : 'Guardar pesada'}</button>
            <button type="button" className="btn sm ghost" onClick={() => { setAbierto(false); setW(nueva()) }}>Cancelar</button>
          </div>
        </div>
      ) : (
        <button type="button" className="btn sm secondary" onClick={() => setAbierto(true)}>+ Nueva pesada</button>
      )}
      <Explica><p>Una vez por semana, el mismo día y en las mismas condiciones. Se apunta lo que va enseñando la báscula, en su orden: peso, BMI, FAT, MUSCLE y V.FAT. La grasa visceral va por niveles: de 1 a 9 normal, de 10 a 14 alto y de 15 a 30 muy alto (manual de la báscula).</p>{pesadas.length > 0 && <p className="leyenda-peso"><span className="verde">✓ ▲ verde</span>: dentro de la referencia o acercándose. <span className="rojo">! ▼ rojo</span>: fuera o alejándose. Sin color: cambio que ni acerca ni aleja. <span className="ambar">◆</span>: esa semana apuntaste algo que pudo influir; está explicado debajo de los gráficos.</p>}</Explica>

      {pesadas.length > 0 && cfg && (
        <div className="row franja">
          <span className="small">Franja de edad, para leer grasa y músculo:</span>
          {FRANJAS.map((f) => (
            <button key={f.id} type="button" className={'chip' + (franja === f.id ? ' on' : '')} aria-pressed={franja === f.id} onClick={() => void setCfg({ franja: f.id })}>{f.nombre}</button>
          ))}
        </div>
      )}
      <div className="charts azules">
        {graficos.map((m) => <MiniChart key={m.k} title={m.titulo} unit={m.k === 'visceral' ? '' : m.unidad} decimals={m.paso === 1 ? 0 : 1} kind={m.k === 'kg' ? 'bar' : 'line'} points={serie(m.k)} notes={lectura(m.k)} />)}
      </div>

      {influencias.length > 0 && (
        <section className="influencias">
          <h2>Qué pudo influir en cada pesada</h2>
          {influencias.map((f) => (
            <div className="item" key={f.id}>
              <div className="main">
                <div><span className="rombo" aria-hidden="true">◆</span> <strong>{f.fecha}</strong>{f.cambio && <span className="muted"> · {f.cambio}</span>}</div>
                {f.factores.length > 0 && <div className="row factores">{f.factores.map((n) => <span key={n} className="tag">{n}</span>)}</div>}
                {f.nota && <div className="meta">{f.nota}</div>}
              </div>
            </div>
          ))}
        </section>
      )}

      {pesadas.length > 0 && (
        <details className="pesadas">
          <summary>Pesadas apuntadas ({pesadas.length})</summary>
          {pesadas.map((x) => (
            <div className="item" key={x.id}>
              <div className="main">
                <div>{x.kg != null ? `${x.kg} kg` : 'Sin peso'}</div>
                <div className="meta">{[fmtDate(x.dia) + (x.hora ? `, ${x.hora}` : ''), ...detalle(x), ...(influyo(x) ? ['◆ ' + influyo(x)] : [])].join(' · ')}</div>
              </div>
              <button type="button" className="btn sm ghost" onClick={() => { setW(x); setAbierto(true); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Editar</button>
              {borrar === x.id
                ? <button type="button" className="btn sm danger" onClick={() => void quitar(x.id!)}>Borrar</button>
                : <button type="button" className="btn sm ghost" aria-label="Borrar esta pesada" onClick={() => setBorrar(x.id!)}>✕</button>}
            </div>
          ))}
        </details>
      )}
    </div>
  )
}

/** Pantalla del pilar Peso (0.51.0). */
export function PesoPagina() {
  return (
    <div>
      <h1>Peso y composición corporal</h1>
      <Peso />
    </div>
  )
}
