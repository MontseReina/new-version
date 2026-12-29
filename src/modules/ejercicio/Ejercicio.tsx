import { Anotaciones } from '../../components/Anotaciones'
import { EjercicioDelDia } from './DelDia'
import { EnergiaDelDia } from './Energia'
import { Ico } from '../../components/Icono'

/** Ejercicio (desde la 0.33.0): cada actividad con su hora y lo que hice y, debajo (0.36.0), pasos, movimiento y entrenamientos del reloj y de Oura. */
export default function Ejercicio() {
  return <Anotaciones modulo="ejercicio" h1="Ejercicio" ico={<Ico n="ejercicio" />} titulo="Actividad realizada" nombre="la actividad"
    vacio="Hoy sin actividad anotada."
    placeholder="Qué hice: caminar 20 min, estiramientos, subir escaleras, tareas de casa… y cómo me sentí"
    encima={(date) => <EnergiaDelDia date={date} />}
    debajo={(date) => <EjercicioDelDia date={date} />}
    pie="Lo anotado aquí servirá para ver qué actividad coincide con más episodios de disautonomía." />
}
