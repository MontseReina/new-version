import { Anotaciones } from '../../components/Anotaciones'

/** Ejercicio (desde la 0.33.0), de momento solo para anotar: cada actividad con su hora y lo que hice. */
export default function Ejercicio() {
  return <Anotaciones modulo="ejercicio" h1="Ejercicio" ico="🏃" titulo="Actividad realizada" nombre="la actividad"
    vacio="Hoy sin actividad anotada."
    placeholder="Qué hice: caminar 20 min, estiramientos, subir escaleras, tareas de casa… y cómo me sentí"
    pie="Lo anotado aquí servirá para ver qué actividad coincide con más episodios de disautonomía." />
}
