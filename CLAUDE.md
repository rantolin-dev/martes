# Un martes cualquiera

Simulacro de incidente para el navegador. Todo en español: código de dominio, textos, commits y documentos.

## Este repositorio es público

- No se sube nada privado: claves, correos, rutas de equipos, nombres de empresas o personas reales.
- Los personajes y los incidentes son inventados. No se usan casos reales ni para inspirar un detalle.
- `pnpm secretos` debe pasar antes de cada commit. No se salta el gancho de git ni se relaja el buscador.
- Si se cuela algo, se avisa a Rubén antes de tocar el historial: lo publicado hay que darlo por conocido.

## Forma de trabajar

- Rubén aprueba el enfoque antes de empezar una fase o de cambiar una regla del juego.
- Se trabaja en ramas y nunca directamente en `main`.
- Manda `docs/`. Si el código y el documento discrepan, se corrige el documento o se pregunta.

## Reglas del código

- `src/motor` es puro: sin DOM, red, `Date`, `Math.random` ni APIs de Node.
- La interfaz no calcula reglas. Pregunta con `opciones` y enseña lo que devuelve `ver`.
- Nada de `oculto` sale por `ver` ni por `opciones` mientras se juega.
- Todo suceso, salvo el primero, indica en `porque` qué lo provocó.
- El contenido no va en el motor: está en `src/contenido/datos/*.yaml`.
- Toda respuesta de una conversación cambia algo. Si no, se borra.
- `docs/guion.md` se genera; no se edita a mano.
- Un cambio que altere un martes existente sube la versión del contenido.

## Comandos

- `pnpm comprobar`: secretos, tipos, estilo y pruebas. Obligatorio antes de cada commit.
- `pnpm dev`: jugar en local.
- `pnpm pantalla`: partida entera con el teclado. Obligatorio si se toca `src/interfaz`.
- `pnpm guion`: actualiza `docs/guion.md` después de tocar una conversación.
- `pnpm sim 4000`: coste medio de cada forma de jugar.
