import { useId, useState, type ReactNode } from 'react'

/** Título de un bloque de la línea nueva (0.57.0) con su «?»: la explicación va plegada y se abre debajo al tocarlo. */
export function Bloque({ titulo, cabecera, ayuda, children, className }: { titulo?: ReactNode; cabecera?: ReactNode; ayuda?: ReactNode; children?: ReactNode; className?: string }) {
  const id = useId()
  const [abierta, setAbierta] = useState(false)
  return (
    <section className={'nl-bloque' + (className ? ' ' + className : '')}>
      {(titulo || cabecera || ayuda) && (
        <div className={'nl-cab' + (cabecera ? ' arriba' : '')}>
          {cabecera ?? (titulo ? <h2 className="nl-titulo">{titulo}</h2> : <span />)}
          {ayuda && <button type="button" className={'nl-ayuda' + (abierta ? ' on' : '')} aria-label={abierta ? 'Cerrar la explicación' : 'Ver la explicación'} aria-expanded={abierta} aria-controls={id} onClick={() => setAbierta(!abierta)}>{abierta ? '×' : '?'}</button>}
        </div>
      )}
      {ayuda && abierta && <p className="nl-nota" id={id}>{ayuda}</p>}
      {children}
    </section>
  )
}

/** Dos bloques, uno al lado del otro. La explicación del que se abra ocupa todo el ancho, debajo de los dos títulos. */
export function Duo({ lados }: { lados: [Lado, Lado] }) {
  const id = useId()
  const [abierta, setAbierta] = useState<number | null>(null)
  return (
    <section className="nl-duo">
      {lados.map((l, i) => (
        <div className="nl-cab junto" key={i}>
          <h2 className="nl-titulo">{l.titulo}</h2>
          <button type="button" className={'nl-ayuda mini' + (abierta === i ? ' on' : '')} aria-label={abierta === i ? 'Cerrar la explicación' : `Ver la explicación de ${l.nombre}`} aria-expanded={abierta === i} aria-controls={id} onClick={() => setAbierta(abierta === i ? null : i)}>{abierta === i ? '×' : '?'}</button>
        </div>
      ))}
      {abierta != null && <p className="nl-nota" id={id}>{lados[abierta].ayuda}</p>}
      {lados.map((l, i) => <div className="nl-bloque" key={i}>{l.children}</div>)}
    </section>
  )
}
type Lado = { titulo: ReactNode; nombre: string; ayuda: ReactNode; children: ReactNode }

/** Título de un bloque ya existente (h3) con su «?»: la explicación va plegada y se abre debajo (0.61.0). */
export function TituloAyuda({ titulo, ayuda, derecha }: { titulo: ReactNode; ayuda: ReactNode; derecha?: ReactNode }) {
  const id = useId()
  const [abierta, setAbierta] = useState(false)
  return (
    <>
      <div className="nl-cab con-h3">
        <h3>{titulo}</h3>
        {derecha}
        <button type="button" className={'nl-ayuda' + (abierta ? ' on' : '')} aria-label={abierta ? 'Cerrar la explicación' : 'Ver la explicación'} aria-expanded={abierta} aria-controls={id} onClick={() => setAbierta(!abierta)}>{abierta ? '×' : '?'}</button>
      </div>
      {abierta && <p className="nl-nota" id={id}>{ayuda}</p>}
    </>
  )
}

/** Un «?» suelto para un texto explicativo: a la izquierda, si hace falta, una línea corta que sí se queda a la vista (0.62.0). */
export function Explica({ resumen, children }: { resumen?: ReactNode; children: ReactNode }) {
  const id = useId()
  const [abierta, setAbierta] = useState(false)
  return (
    <div className="nl-explica">
      <div className="nl-cab">
        <span className="nl-sub">{resumen}</span>
        <button type="button" className={'nl-ayuda' + (abierta ? ' on' : '')} aria-label={abierta ? 'Cerrar la explicación' : 'Ver la explicación'} aria-expanded={abierta} aria-controls={id} onClick={() => setAbierta(!abierta)}>{abierta ? '×' : '?'}</button>
      </div>
      {abierta && <div className="nl-nota" id={id}>{children}</div>}
    </div>
  )
}
