/** Icono de línea de cada casilla de síntomas (desde la 0.55.0; antes, emoticonos solo en Dolor), por palabras clave
 *  genéricas del nombre, sin datos personales. La primera regla que coincide gana; si ninguna coincide, el icono del grupo.
 *  El tono es la familia de color del manual de marca: solo acompaña, el nombre sigue diciendo qué es. */
export type IconoSintoma = { n: string; tono: string }
type Regla = [RegExp, string, string]

const OPCION: Regla[] = [
  [/^(ok|bien|buena|bueno|normal|bonito|ningun[ao]?|nada|sin )/, 'bien', 'calma'],
  [/alivio|tumbad/, 'tumbada', 'calma'],
  [/pegajos|espes|grumos/, 'gota_poca', 'dolor'],
  [/cremos|lechos|blanc/, 'gota_llena', 'dolor'],
  [/clara de huevo|elastic|transparent|acuos/, 'gota_hilo', 'dolor'],
  [/atipic|mal olor|verdos|amarillent/, 'gota_aviso', 'dolor'],
  [/media|faja|compresi/, 'medias', 'calma'],
  [/ibuprofeno|paracetamol|analgesic|medicac/, 'suplementos', 'calma'],
  [/fri[oa]|helad|escalofrio/, 'copo', 'piel'],
  [/sofoco|calor|rubor|enrojec|cara roja|fiebre|quema|ardor de piel/, 'llama', 'dolor'],
  [/sudor|sangre|sangrado|flujo|orina/, 'gotas', 'dolor'],
  [/migrana|cefalea|cabeza/, 'cabeza', 'neuro'],
  [/niebla|concentra|memoria|confus|despist|desreal|aturdi/, 'cerebro', 'neuro'],
  [/mareo|vertigo|inestab|desmayo|sincope|desvanec/, 'espiral', 'neuro'],
  [/vision|vista|ojo|borros|fotofob|aura/, 'ojo', 'neuro'],
  [/oido|zumbido|acufeno|ruido|sonido/, 'oido', 'neuro'],
  [/temblor|hormigueo|calambre|parestesia|entumec|adormec|pinchazo|espasmo|sacudida/, 'rayo', 'neuro'],
  [/ansiedad|nervios|alarma|irritab|enfad|agobi|estres|panico|inquiet|rabia/, 'ola', 'animo'],
  [/triste|llanto|llor|apatia|deprim|bajon|animo bajo|desanim/, 'cara_triste', 'animo'],
  [/alegr|content|calma|tranquil|motivad|feliz|animad/, 'emocional', 'animo'],
  [/insomnio|sueno|dormi|despert|pesadilla/, 'luna', 'animo'],
  [/agotamiento|cansancio|fatiga|debilidad|sin fuerza/, 'bateria_baja', 'dolor'],
  [/energica|alto rendimiento|activa/, 'rayo', 'calma'],
  [/ni fu ni fa|regular/, 'bateria', 'calma'],
  [/taquicardia|palpitac|corazon|opresion|pecho/, 'corazon', 'dolor'],
  [/congestion|nasal|nariz|estornud|respir|aire|tos|garganta/, 'aire', 'piel'],
  [/nausea|vomit|arcada/, 'cara_nausea', 'digestivo'],
  [/hinchaz|distens|saciedad/, 'hinchazon', 'digestivo'],
  [/gases|eruct|flatul/, 'burbujas', 'digestivo'],
  [/estomago|barriga|abdom|reflujo|ardor|acidez|digest|diarrea|estrenim|disfagia|tragar|deposic|defeca/, 'digestivo', 'digestivo'],
  [/hambre|apetito|antojo/, 'plato', 'digestivo'],
  [/articul|sublux|luxac|lumbar|cadera|cuello|rodilla|espalda|hueso|cervical|hombro|mandibula/, 'hueso', 'dolor'],
  [/pierna|pies|manos|morad/, 'de_pie', 'dolor'],
  [/picor|comezon|habon|roncha|granito|dermograf|acne|hematoma|herpes|erupcion|sequedad|seca|grasa/, 'piel', 'piel'],
  [/cabello|pelo|cabelludo|encrespad|caida/, 'cabello', 'piel'],
  [/colico|utero|regla|menstru/, 'colico', 'dolor'],
  [/ovulacion|ovari/, 'ovulo', 'dolor'],
  [/seno|mama|pecho/, 'senos', 'dolor'],
  [/pelvi|vulva|libido|deseo/, 'sintomas', 'dolor'],
  [/dolor|molestia/, 'rayo', 'dolor'],
]
const GRUPO: Regla[] = [
  [/energia/, 'bateria', 'calma'],
  [/neuro/, 'cerebro', 'neuro'],
  [/emocion|animo/, 'emocional', 'animo'],
  [/compresion/, 'medias', 'calma'],
  [/digest/, 'digestivo', 'digestivo'],
  [/hambre/, 'plato', 'digestivo'],
  [/dolor/, 'rayo', 'dolor'],
  [/piel|herpes/, 'piel', 'piel'],
  [/cabello/, 'cabello', 'piel'],
  [/secrecion/, 'gotas', 'dolor'],
  [/sexual/, 'corazon', 'dolor'],
]
const norma = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const busca = (rs: Regla[], t: string): IconoSintoma | null => {
  const r = rs.find(([re]) => re.test(t))
  return r ? { n: r[1], tono: r[2] } : null
}

/** Icono de una casilla; null si ni la opción ni su grupo dicen nada reconocible (sale solo el nombre). */
export function iconoOpcion(grupo: { id: string; nombre: string }, opcion: string): IconoSintoma | null {
  return busca(OPCION, norma(opcion)) ?? busca(GRUPO, norma(grupo.id + ' ' + grupo.nombre))
}
