import { Link } from 'react-router-dom'
import { Icono, hayIcono } from '../components/Icono'
import { seccionesDePilares } from '../secciones'
import { Ico } from '../components/Icono'

export function Mas() {
  return (
    <div>
      <h1>Pilares</h1>
      <div className="card">
        {seccionesDePilares().map((p) => (
          <Link key={p.id} to={p.to} className="objetivo"><span className="ico" aria-hidden="true">{hayIcono(p.id) ? <Icono n={p.id} /> : p.ico}</span><strong>{p.name}</strong><span className="estado">{p.preparacion ? 'En preparación' : ''}</span></Link>
        ))}
      </div>
      <h2>La app</h2>
      <div className="card">
        <Link to="/avisos" className="objetivo"><span className="ico" aria-hidden="true"><Ico n="campana" /></span><strong>Avisos en el móvil</strong><span className="estado">Ayuno, agua, kcal, dormir</span></Link>
        <Link to="/datos" className="objetivo"><span className="ico" aria-hidden="true"><Ico n="datos" /></span><strong>Mis datos</strong><span className="estado">Copia completa</span></Link>
        <Link to="/ajustes" className="objetivo"><span className="ico" aria-hidden="true"><Ico n="ajustes" /></span><strong>Ajustes</strong><span className="estado">Cuenta y versión</span></Link>
      </div>
    </div>
  )
}
