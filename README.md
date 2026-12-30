# Un martes cualquiera

Son las 9:07. En almacén no se abren los pedidos. Seguro que no es nada.

Un simulacro de incidente que se juega en el navegador. Diriges la tecnología de una empresa inventada y tienes hasta las 19:30 para entender qué pasa, pararlo, recuperar el servicio y contarlo bien. Puede ser un ataque, un despiste o un proveedor con un mal día. Al final ves qué estaba ocurriendo de verdad mientras decidías a ciegas.

> La empresa, las personas, las cifras y los incidentes son ficticios.

## Estado

En construcción. El motor ya simula un martes entero; todavía no hay interfaz.

| Hecho                                    | Pendiente                                |
| ---------------------------------------- | ---------------------------------------- |
| Azar con semilla y código de partida     | Revisión del guion                       |
| Reloj, equipo y registro causal          | Interfaz y partida guardada              |
| Pistas, contención, recuperación y coste | Equilibrio con las conversaciones dentro |
| Contenido en YAML con validador          | La oficina en pixel art                  |
| Conversaciones, promesas y confianza     |                                          |

## Ideas que sostienen el diseño

- **Mismo código, mismo martes.** Nada depende del reloj real ni de un azar suelto. ESLint lo impide.
- **Cada suceso sabe qué lo provocó.** Con eso se explica al final por qué salió como salió.
- **Lo oculto no se filtra.** Una prueba compara dos martes con las mismas pistas y distinta causa: la interfaz debe verlos idénticos.
- **El equilibrio se mide.** Un simulador juega miles de partidas y las pruebas fallan si el coste se aleja de lo previsto.

## Probarlo

Hace falta Node 22.18 o posterior y pnpm 12.

```bash
pnpm install
pnpm test          # pruebas del motor, de equilibrio y del buscador de secretos
pnpm contenido     # valida los YAML y genera lo que usa el juego
pnpm guion         # escribe docs/guion.md para leer las conversaciones seguidas
pnpm sim 4000      # cuánto cuesta cada forma de jugar
pnpm comprobar     # todo lo que se exige antes de subir
```

`pnpm install` activa un gancho de git que busca secretos antes de cada subida.

## Estructura

```
src/motor/       reglas puras: sin pantalla, sin reloj real, sin azar suelto
src/contenido/   datos en YAML, esquemas y validador
herramientas/    simulador y buscador de secretos
pruebas/
docs/            cómo funciona el juego y cómo está hecho
```

## Autor

Rubén Antolín · [rubenantolin.com](https://rubenantolin.com)

El código se puede leer, pero de momento no tiene licencia de uso.
