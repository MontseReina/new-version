import type { ReactNode } from 'react'
import type { Tecla } from './bascula'

/** Dibujos propios para los alimentos que no tienen emoji (colores de la ilustración, no de la interfaz). */
const hoja = '#4f8a3c', tallo = '#6b4a2b'
const granos = (c: string, ps: [number, number][], r = 2.1) => ps.map(([x, y]) => <ellipse key={x + '-' + y} cx={x} cy={y} rx={r} ry={r * 1.15} fill={c} />)
const DIBUJOS: { [id: string]: ReactNode } = {
  granada: <>
    <path d="M13 8l-2-5 3.2 1.8L16 2l1.8 2.8L21 3l-2 5z" fill="#b4232c" /><circle cx="16" cy="18.5" r="11.5" fill="#cf2f3a" />
    <path d="M16 10c5 0 8.5 4 8.5 8.6 0 4.8-4 8.4-8.5 8.4s-8.5-3.6-8.5-8.4C7.5 14 11 10 16 10z" fill="#fbe3c8" />
    {granos('#a3122a', [[12, 14.5], [16, 13.5], [20, 14.5], [10.5, 18.8], [14.2, 18], [17.9, 18], [21.5, 18.8], [12.5, 22.6], [16, 22], [19.5, 22.6]])}
  </>,
  higos: <>
    <path d="M12 6.5c.5-2 1.5-3.5 1.8-4.5l1.8.4c-.2 1.5-.2 2.6.4 4.1z" fill={hoja} /><path d="M14 5.5c1.5 4 8 7 8 13.5A8.5 8.5 0 0 1 5 19C5 12.5 12 9.5 14 5.5z" fill="#5b3a78" />
    <path d="M10 13c-2 2.5-2.8 5-2 8M14 11v12M18 13.5c1.5 2.5 2 5 1.2 7.5" stroke="#8a68a8" strokeWidth="1" fill="none" />
    <ellipse cx="23" cy="23" rx="7" ry="7" fill="#5b3a78" /><ellipse cx="23" cy="23" rx="5.6" ry="5.6" fill="#f3dcb8" /><ellipse cx="23" cy="23" rx="4" ry="4" fill="#c8455a" />
    {granos('#f7d58a', [[21.5, 22], [24.5, 22], [23, 24.8]], .7)}
  </>,
  lichi: <>
    <path d="M12 8C13 5 16 3 20 3" stroke={tallo} strokeWidth="1.6" fill="none" /><circle cx="11.5" cy="17" r="9" fill="#d1425a" />
    {granos('#a82a43', [[8, 12.5], [12, 11.5], [15.5, 14], [6, 17], [10, 16.5], [14, 18.5], [8, 21], [12, 22.5]], 1)}
    <circle cx="22" cy="21" r="8" fill="#d1425a" /><path d="M15 18.5a7.6 7.6 0 0 1 14.5 1c-2 2-12 2.5-14.5-1z" fill="#d1425a" /><path d="M14.6 20c3 2.6 12 2.3 15.2-.2A8 8 0 1 1 14.6 20z" fill="#f6f1ea" /><ellipse cx="22" cy="25" rx="2.2" ry="2.8" fill="#5a3322" />
  </>,
  grosellas: <>
    <path d="M16 2c0 8 1 14-1 25" stroke={hoja} strokeWidth="1.5" fill="none" /><path d="M16 5c4-4 9-3 11 0-3 3-8 4-11 0z" fill={hoja} />
    {([[10.5, 10.5], [20.5, 12], [10, 17], [20, 18.5], [12, 23], [18.5, 24.5], [15, 28]] as [number, number][]).map(([x, y]) => <g key={y}><circle cx={x} cy={y} r="3.5" fill="#d6202f" /><circle cx={x - 1.1} cy={y - 1.2} r="1" fill="#ff9c9c" /></g>)}
  </>,
  ciruela: <>
    <path d="M16 8c0-2.5 1-4.5 3-6" stroke={tallo} strokeWidth="1.8" fill="none" /><path d="M18 5c3-3 7-3 9-1-2 3-6 4-9 1z" fill={hoja} />
    <ellipse cx="16" cy="18.5" rx="11" ry="11.5" fill="#6b2f74" /><path d="M16 7.5c-3 6-3 15 .5 22" stroke="#4a1d52" strokeWidth="1.3" fill="none" /><ellipse cx="10.5" cy="14.5" rx="2.2" ry="3.6" fill="#a873b0" />
  </>,
  pitaya: <>
    <path d="M6 10L2 6l7 1 2-5 4 4 5-4 1 5 7-1-3 5 4 4-5 1 2 6-6-1z" fill="#6fae4a" /><ellipse cx="16" cy="18" rx="11" ry="12" fill="#e2307f" /><ellipse cx="16" cy="18.5" rx="8.6" ry="9.5" fill="#fbf6f3" />
    {granos('#2a2326', [[12, 14], [16, 12.5], [20, 14.5], [10.5, 18.5], [14.5, 17.5], [18, 18.5], [21.5, 19], [12.5, 22.5], [16, 22], [19.5, 23], [16, 25.8]], .8)}
  </>,
  nabo: <>
    <path d="M15 9C10 7 8 4 9 1c4 1 6 4 6.5 7C16 5 18 2 22 1c1 4-1 7-5 8z" fill={hoja} /><path d="M16 8c6 0 9.5 3.5 9.5 8 0 6-6.5 8-9.5 15-3-7-9.5-9-9.5-15C6.5 11.5 10 8 16 8z" fill="#f4eef2" /><path d="M16 8c6 0 9.5 3.5 9.5 8H6.5C6.5 11.5 10 8 16 8z" fill="#c24a86" />
  </>,
  remolacha: <>
    <path d="M14.5 10C9 8 8 4 9 1c4 1 6 4 6.5 8C16 5 18 2 22 1c1 4-1 7-5.5 9z" fill={hoja} /><path d="M15.5 10V3" stroke="#a11d4f" strokeWidth="1.5" /><path d="M16 9c7 0 10.5 4 10.5 8.5 0 6-7 7.5-10.5 13.5-3.5-6-10.5-7.5-10.5-13.5C5.5 13 9 9 16 9z" fill="#8a1846" /><path d="M9 16c2-3 5-4 9-3.5M8.5 20c3 1.5 8 2 13 .5" stroke="#b8436f" strokeWidth="1.2" fill="none" />
  </>,
  papaya: <>
    <path d="M16 2c6 3 9.5 9 9.5 15.5S21 30 16 30 6.5 24 6.5 17.5 10 5 16 2z" fill="#7fa63a" /><path d="M16 4.5c4.8 3 7.5 8 7.5 13S20 28 16 28s-7.5-5.5-7.5-10.5 2.7-10 7.5-13z" fill="#f38b3c" /><ellipse cx="16" cy="18.5" rx="3.6" ry="6" fill="#ffd08a" />
    {granos('#2b211c', [[15, 15], [17.2, 16], [14.8, 18], [17, 19.2], [15, 21], [17, 22.2]], 1)}
  </>,
  algarroba: <>
    <path d="M5 6c3 11 10 18 21 20 2 .4 3-2.6 1-3.5C18 19 12 13 9 5 8 3 4.5 4 5 6z" fill="#5a3420" /><path d="M12 3c2 8 7 13 15 15 2 .5 2.8-2.2 1-3-6-2.5-10-6.5-12.5-12.5C14.7.8 11.6 1.4 12 3z" fill="#7a4a2c" />{granos('#3c2114', [[9.5, 12], [13, 17], [18, 21]], 1.1)}
  </>,
  pimienta: <>
    {([[10, 12, 5], [20.5, 10, 4.5], [16, 20, 5.5], [25, 19, 4], [7.5, 23, 4.2]] as [number, number, number][]).map(([x, y, r]) => <g key={x}><circle cx={x} cy={y} r={r} fill="#37302c" /><path d={`M${x - r * .5} ${y - r * .3}q${r * .5} ${-r * .4} ${r} 0M${x - r * .5} ${y + r * .3}q${r * .5} ${r * .4} ${r} 0`} stroke="#7a6f67" strokeWidth=".9" fill="none" /></g>)}
  </>,
  canela: <>
    <g transform="rotate(-38 16 16)"><rect x="3" y="9" width="26" height="6" rx="3" fill="#a3602f" /><ellipse cx="29" cy="12" rx="1.6" ry="3" fill="#5f3417" /><rect x="3" y="17" width="26" height="6" rx="3" fill="#b97440" /><ellipse cx="29" cy="20" rx="1.6" ry="3" fill="#5f3417" /><path d="M6 11.5h19M6 19.5h19" stroke="#7d4620" strokeWidth=".8" /></g>
  </>,
  ajo_negro: <>
    <path d="M16 2c.5 4 1 6 3.5 8.5 4 3 7.5 6 7.5 11 0 5-5 8.5-11 8.5S5 26.5 5 21.5c0-5 3.5-8 7.5-11C15 8 15.5 6 16 2z" fill="#d9c7ae" /><path d="M16 9c5 4 8 8 8 12.5S20.5 28 16 28s-8-2-8-6.5S11 13 16 9z" fill="#2a2120" /><path d="M16 10v17.5M12 14.5c-1.8 4-1.8 8 0 12M20 14.5c1.8 4 1.8 8 0 12" stroke="#6a5753" strokeWidth="1" fill="none" />
  </>,
}

/** Dibujo de un alimento: el propio si lo tiene; si no, su emoji. */
export function Emo({ t }: { t: Tecla }) {
  const d = DIBUJOS[t.id]
  return d ? <svg className="emo-svg" viewBox="0 0 32 32" aria-hidden="true">{d}</svg> : <span aria-hidden="true">{t.emo}</span>
}
