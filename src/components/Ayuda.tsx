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
