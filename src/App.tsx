import { HashRouter, MemoryRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './auth/AuthProvider'
import { Login } from './auth/Login'
import { Layout } from './components/Layout'
import { supabase } from './lib/supabase'
import { modules } from './modules'
import CargarBiohacking from './modules/biohacking/Cargar'
import CargarNutricion, { CargarAjusteNutricion } from './modules/nutricion/Cargar'
import Cargar from './modules/sintomas/Cargar'
import { PasoMadrugada } from './modules/sintomas/useGrupos'
import { pilares } from './pilares'
import Aviso from './modules/avisos/Aviso'
import Avisos from './modules/avisos/Avisos'
import { Ajustes } from './pages/Ajustes'
import { Datos } from './pages/Datos'
import { EnPreparacion } from './pages/EnPreparacion'
import { Inicio } from './pages/Inicio'
import { Mas } from './pages/Mas'
import CargarEstado from './modules/estado/Cargar'
import Estado from './modules/estado/Estado'
import { DEMO } from './store/repo'

/** Rutas de antes de la 0.43.0 (accesos guardados y la vuelta de Google). */
function AMiEstado({ calendario }: { calendario?: boolean }) {
  const { search } = useLocation()
  return <Navigate to={'/estado' + search} state={{ calendario }} replace />
}

function Rutas() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Inicio />} />
        {modules.flatMap((m) => {
          const el = m.Page ? <m.Page /> : <EnPreparacion name={m.name} />
          return [<Route key={m.id} path={m.path} element={el} />, <Route key={m.id + 'd'} path={m.path + '/:date'} element={el} />]
        })}
        {pilares.filter((p) => !p.enModulos).map((p) => <Route key={p.id} path={p.path} element={p.Page ? <p.Page /> : <EnPreparacion name={p.name} />} />)}
        <Route path="cargar/nutricion/:datos" element={<CargarNutricion />} />
        <Route path="cargar/nutricion-ajuste/:datos" element={<CargarAjusteNutricion />} />
        <Route path="cargar/biohacking/:datos" element={<CargarBiohacking />} />
        <Route path="estado/diagnosticos" element={<Estado ver="diagnosticos" />} />
        <Route path="estado/hago" element={<Estado ver="hago" />} />
        <Route path="pendientes" element={<AMiEstado />} />
        <Route path="calendario" element={<AMiEstado calendario />} />
        <Route path="diagnosticos" element={<Navigate to="/estado/diagnosticos" replace />} />
        <Route path="cargar/estado/:datos" element={<CargarEstado />} />
        <Route path="cargar/:datos" element={<Cargar />} />
        <Route path="avisos" element={<Avisos />} />
        <Route path="aviso" element={<Aviso />} />
        <Route path="mas" element={<Mas />} />
        <Route path="datos" element={<Datos />} />
        <Route path="ajustes" element={<Ajustes />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export function App() {
  const { session } = useAuth()
  // Demostración: sin cuenta ni base de datos; los datos se quedan en este navegador.
  if (DEMO) return <MemoryRouter initialEntries={[window.location.hash.slice(1) || (import.meta.env.VITE_DEMO_START as string | undefined) || '/']}><PasoMadrugada /><Rutas /></MemoryRouter>
  if (!supabase) {
    return <main className="login"><h1>New Version</h1><p className="error">Esta copia de la app no está conectada a la base de datos.</p></main>
  }
  if (session === undefined) return <main className="login"><p className="muted">Cargando…</p></main>
  if (!session) return <Login />
  return <HashRouter><PasoMadrugada /><Rutas /></HashRouter>
}
