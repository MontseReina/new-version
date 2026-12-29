import { useEffect, useRef, useState } from 'react'
import { LUZ, TECLAS, type AlimDia } from './bascula'
import { leerDictado, nombreDuda } from './dictado'
import { Emo } from './Dibujos'
import { Ico } from '../../components/Icono'

interface Reco {
  lang: string; continuous: boolean; interimResults: boolean
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void; stop: () => void; abort: () => void
}
/** Voz del navegador. En la app instalada en un iPhone no es fiable: ahí se usa el micrófono del teclado. */
const crearReco = (): (new () => Reco) | null => {
  const w = window as unknown as { SpeechRecognition?: new () => Reco; webkitSpeechRecognition?: new () => Reco }
  if ((navigator as { standalone?: boolean }).standalone) return null
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}
/** Silencio tras el que deja de escuchar. */
const SILENCIO_MS = 3500

/**
 * Di (o escribe) lo que has comido y se marca solo en la toma elegida. Se relee entero con cada cambio: lo que este
 * dictado había puesto se sustituye por la lectura nueva («ajo» → «ajo negro»); lo marcado a mano no se toca.
 */
export function Dictado({ toma, poner, escribir }: {
  toma: string
  /** Sustituye en la toma los alimentos que puso este dictado (`antes`) por los de ahora. Devuelve los que de verdad ha añadido. */
  poner: (antes: string[], ahora: AlimDia[]) => string[]
  /** Apunta con palabras lo que no está en la báscula. */
  escribir: (texto: string) => void
}) {
  const [texto, setTexto] = useState('')
  const [oyendo, setOyendo] = useState(false)
  const [aviso, setAviso] = useState('')
  const [elegidos, setElegidos] = useState<{ [duda: string]: string }>({})
  const [escritos, setEscritos] = useState<string[]>([])
  const puestos = useRef<string[]>([])
  const reco = useRef<Reco | null>(null)
  const corte = useRef<number | undefined>(undefined)
  const sinVoz = useRef(false)
  const caja = useRef<HTMLInputElement>(null)
  const leido = leerDictado(texto)

  const aplicar = (t: string, elec: { [d: string]: string }) => {
    const l = leerDictado(t)
    const ids = new Set(l.alim.map((a) => a.id))
    const ahora = [...l.alim, ...l.dudas.flatMap((d) => (elec[d.texto] && !ids.has(elec[d.texto]) ? [{ id: elec[d.texto] }] : []))]
    puestos.current = poner(puestos.current, ahora)
  }
  const cambiar = (t: string) => { setTexto(t); aplicar(t, elegidos) }
  const empezarOtro = () => { puestos.current = []; setTexto(''); setElegidos({}); setEscritos([]); setAviso('') }

  const alTeclado = () => { caja.current?.focus(); setAviso('Toca el micrófono del teclado y dilo: se va marcando solo.') }
  const hablar = () => {
    if (oyendo) { reco.current?.stop(); return }
    const C = sinVoz.current ? null : crearReco()
    empezarOtro()
    if (!C) { alTeclado(); return }
    const r = new C()
    r.lang = 'es-ES'; r.continuous = true; r.interimResults = true
    const espera = () => { window.clearTimeout(corte.current); corte.current = window.setTimeout(() => r.stop(), SILENCIO_MS) }
    r.onresult = (e) => {
      const t = Array.from({ length: e.results.length }, (_, i) => e.results[i][0].transcript.trim()).join(' ')
      setTexto(t); aplicar(t, {}); espera()
    }
    r.onerror = (e) => {
      if (e.error === 'no-speech' || e.error === 'aborted') return
      sinVoz.current = true
      setAviso(e.error === 'not-allowed' ? 'El navegador no tiene permiso para el micrófono. Toca el recuadro y usa el micrófono del teclado.' : 'Aquí no funciona la voz del navegador. Toca el recuadro y usa el micrófono del teclado.')
    }
    r.onend = () => { window.clearTimeout(corte.current); setOyendo(false); reco.current = null }
    reco.current = r
    try { r.start(); setOyendo(true); window.clearTimeout(corte.current); corte.current = window.setTimeout(() => r.stop(), 9000) } catch { sinVoz.current = true; alTeclado() }
  }
  useEffect(() => () => { window.clearTimeout(corte.current); if (reco.current) { reco.current.onresult = null; reco.current.abort() } }, [])

  const dudas = leido.dudas.filter((d) => !elegidos[d.texto])
  const resto = leido.resto.filter((r) => !escritos.includes(r))
  return (
    <div className="dictado">
      <div className="dictado-fila">
        <button type="button" className={'dictado-micro' + (oyendo ? ' oyendo' : '')} aria-pressed={oyendo} onClick={hablar}>{oyendo ? '■ Parar' : <><Ico n="micro" /> Decir</>}</button>
        <input ref={caja} type="text" aria-label={`Di o escribe lo que has tomado en ${toma}`} placeholder={oyendo ? 'Te escucho…' : 'Pavo, trigo sarraceno, olivas…'} value={texto} autoComplete="off" enterKeyHint="done"
          onChange={(e) => cambiar(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.currentTarget.blur(); if (!dudas.length && !resto.length) empezarOtro() } }} />
        {texto && !oyendo && <button type="button" className="btn sm secondary" onClick={empezarOtro}>Listo</button>}
      </div>
      {aviso && <div className="small muted" role="status">{aviso}</div>}
      {texto && (
        <div aria-live="polite" className="dictado-leido">
          {leido.alim.length > 0 && <div className="small">✓ {leido.alim.map((a) => TECLAS.get(a.id)!.nombre).join(' · ')}</div>}
          {dudas.map((d) => (
            <div key={d.texto} className="small">¿Qué {nombreDuda(d.texto)}?
              <div className="chips">
                {d.ids.map((id) => { const k = TECLAS.get(id)!; return <button type="button" key={id} className={'chip dictado-chip ' + LUZ[k.clase]} onClick={() => { const e = { ...elegidos, [d.texto]: id }; setElegidos(e); aplicar(texto, e) }}><Emo t={k} /> {k.nombre}</button> })}
              </div>
            </div>
          ))}
          {!oyendo && resto.map((r) => <div key={r} className="small">No encuentro «{r}». <button type="button" className="linkbtn" onClick={() => { escribir(r); setEscritos([...escritos, r]) }}>Apuntarlo escrito</button></div>)}
        </div>
      )}
    </div>
  )
}
