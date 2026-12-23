# New Version — notas para Claude

- App personal de salud de la propietaria del repositorio. Una sola usuaria; preparada para más.
- Mismo método que el repositorio `Cuaderno` (Huma): demostración → visto bueno → versión numerada. No publicar sin aprobación.
- Idioma de la interfaz y de los comentarios: español de España.
- Nunca incluir datos personales o de salud en el código, tampoco como datos de ejemplo.
- Acceso a datos solo a través de `src/store/repo.ts`. Módulos en `src/modules/<nombre>/`, dados de alta en `src/modules/index.ts`.
- Estilos solo con las variables de `src/styles/tokens.css`.
- Cambios de tablas: editar `supabase/schema.sql`, subir `SCHEMA_VERSION` y añadir la migración en `supabase/`.
- Subir `APP_VERSION` (`src/lib/version.ts`) y `version` de `package.json` en cada publicación.
- Comidas: sin gramos. Las kilocalorías (estimadas por plato) solo como suelo que alcanzar, nunca como tope ni con avisos por pasarse. La referencia es la cifra diaria pautada por nutrición clínica (`kcal_min`) o, sin ella, lo previsto en su propio menú del día; nunca una cifra puesta por Claude. Sin ayunos ni restricción calórica como marco.
- Kilocalorías de lo escrito en «Otro»: catálogo genérico en `src/modules/nutricion/alimentos.ts` (raciones caseras, sin datos personales). En comida y cena (plato dibujado) los estados son «Hecha» y «No»: la cantidad sale del plato, con el reparto `partes` de cada plato (proporciones de verdura, proteína e hidratos) guardado en los ajustes de la usuaria.
- Registro de comidas (desde la 0.42.0): alimento a alimento con la báscula de la histamina (`src/modules/nutricion/bascula.ts`, dato `TomaDia.alim`), sin menú en pantalla. Lo del menú y el plato dibujado solo sirve para leer los días anteriores. El semáforo orienta para buscar patrones: nunca sugiere quitar alimentos.
- Avisos al móvil: reglas en `src/modules/avisos/reglas.ts`; la función `supabase/functions/avisos/index.ts` se genera con `npm run build:avisos` y se pega en Supabase (Verify JWT desactivado). No necesita secretos: crea sus claves VAPID por usuaria. Volver a generarla y desplegarla cuando cambien las reglas o la lógica de Nutrición, Hidratación o Ciclo.
- Oura: la función `supabase/functions/oura/index.ts` es la única que escribe el documento diario `oura`; se pega en Supabase (Verify JWT desactivado, secretos `OURA_CLIENT_ID` y `OURA_CLIENT_SECRET`) y `supabase/oura-cron.sql` la llama cada 30 minutos. Las demás áreas solo leen de `oura`.
- Mi estado (desde la 0.43.0, `src/modules/estado/`): reúne pendientes y calendario, que siguen en sus módulos, y añade diagnósticos, «Qué hago» y dudas en los ajustes (`estado`). Sus datos se cargan por enlace (`#/cargar/estado/…`), nunca en el código. Los pendientes no se copian como eventos: los eventos viajan a Google.
- Suplementos habituales (desde la 0.46.0): los productos con `auto` se dan por hechos cada día sin escribir el registro; `tomasDe` y `clavesDe` (`src/modules/suplementos/logica.ts`) son la única forma de leer las tomas de un día. El último día se guarda como `retirado` (día siguiente) y lo que está en espera lleva `retirado` y `espera`. Los avisos al móvil solo miran lo marcado a mano.
- Nurosym (desde la 0.48.0, `src/modules/nurosym/`): sesiones en el registro diario `nurosym`, en pantalla arriba del todo de Oura Ring. La app registra lo sentido y con qué puede tener que ver según ella; no atribuye causas ni recomienda intensidad.
- Días alternos (desde la 0.49.0): `alternos` guarda el primer día en que toca. Lo que está en espera puede llevar `arranque` (pauta de los primeros meses) y `meses` (duración total); `empezar` los convierte en `historial`, `alternos` y `retirado`. Para saber si un día toca, solo `delDia` o `toca`.
