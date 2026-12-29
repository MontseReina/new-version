import { Anotaciones } from '../../components/Anotaciones'
import { SesionesOura } from './SesionesOura'
import { Ico } from '../../components/Icono'

/** Emocional (desde la 0.33.0): lo que ha pasado y puede afectar al sistema nervioso, con su hora. Igual que Ejercicio. */
export default function Emocional() {
  return <Anotaciones modulo="emocional" h1="Emocional" ico={<Ico n="emocional" />} titulo="Lo que me ha afectado hoy" nombre="la anotación"
    vacio="Hoy sin nada anotado."
    placeholder="Qué pasó: una discusión, un enfado, una preocupación, una mala noticia, una situación de estrés… y cómo me quedé"
    debajo={(date) => <SesionesOura date={date} />}
    pie="Estrés, discusiones o disgustos pueden influir en el sistema nervioso: anotarlos con su hora ayuda a ver si coinciden con los episodios de disautonomía." />
}
