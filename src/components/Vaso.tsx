/** Vaso que se llena hacia el objetivo de líquidos del día (Hidratación, 0.27.0). Desde la 0.55.0, con los colores
 *  del manual (agua en azul grisáceo, borde en verde oliva): ya no cambia a rosa o amarillo; lo que falta lo dice el texto. */
export function Vaso({ total, objetivo }: { total: number; objetivo: number; nivel?: 'verde' | 'amarillo' | 'rojo' }) {
  const pct = objetivo > 0 ? Math.min(1, total / objetivo) : 0
  const y0 = 12, y1 = 142, alto = y1 - y0
  const nivelY = y1 - alto * pct
  const vaso = 'M14 12 L96 12 L84 142 L26 142 Z'
  return (
    <svg className="vaso" viewBox="0 0 110 154" role="img" aria-label={`${total} de ${objetivo} ml (${Math.round(pct * 100)} %)`}>
      <defs><clipPath id="vaso-clip"><path d={vaso} /></clipPath></defs>
      <rect x="0" y={nivelY} width="110" height={y1 - nivelY} className="vaso-agua" clipPath="url(#vaso-clip)" />
      {pct > 0 && pct < 1 && <path d={`M10 ${nivelY} q 12 -4 24 0 t 24 0 t 24 0 t 24 0`} fill="none" className="vaso-ola" strokeWidth="1.5" clipPath="url(#vaso-clip)" />}
      <line x1="20" x2="90" y1={y0 + alto / 2} y2={y0 + alto / 2} className="vaso-mitad" strokeDasharray="3 3" strokeWidth="1" />
      <path d={vaso} className="vaso-borde" fill="none" strokeWidth="2.5" strokeLinejoin="round" />
      <text x="55" y={y0 + alto / 2 - 4} textAnchor="middle" fontSize="10" className="vaso-pista">50 %</text>
      <text x="55" y="92" textAnchor="middle" fontSize="20" fontWeight="800" className="vaso-cifra">{Math.round(pct * 100)} %</text>
    </svg>
  )
}
