# El motor

```ts
const motor = crearMotor(contenido);
motor.crearPartida(codigo, modo); // prepara el martes de ese código
motor.opciones(partida); // qué se puede decidir, cuánto cuesta y por qué no
motor.aplicar(partida, decision); // devuelve una partida nueva
motor.ver(partida); // lo que puede enseñar la interfaz
motor.repetir(codigo, modo, decisiones);
```

## Decisiones técnicas

**Un hilo de azar por asunto.** La causa, cada pista y el estado de la empresa derivan del código por separado. Añadir una pista no cambia los martes que ya existían.

**El código lleva la versión del contenido** (`MARTES-1-4F7K`). Un código de otra versión se rechaza con un aviso en lugar de dar otro martes en silencio.

**El tiempo se calcula minuto a minuto** hasta el siguiente suceso. Son 623 pasos en el peor caso: es más simple que resolver fórmulas y no se nota.

**Repetir es volver a decidir.** La partida guarda sus decisiones. Aplicarlas de nuevo desde el principio da el mismo estado, y de ahí saldrán la partida guardada y el «¿y si…?».

**Los sucesos ocultos se renumeran al enseñarlos.** Un salto en la numeración diría que algo ha pasado sin que el jugador lo vea.

## Equilibrio

`pnpm sim` juega con cinco estrategias que solo usan `ver` y `opciones`, como una persona. Las pruebas comparan sus costes con los del prototipo del diseño, con un margen del 5 %.

Hay una diferencia buscada. En un secuestro, «aislar primero» cuesta más que en el prototipo (unos 17.300 € frente a 14.500 €), porque ahora reconectar la red por un mal diagnóstico reabre el ataque. Sin esos casos, los costes coinciden.

## Contenido

Los YAML de `src/contenido/datos/` pasan por dos controles antes de llegar al juego: la forma de cada archivo y que todo lo que se menciona exista. `pnpm contenido` se detiene con la lista completa de errores.

Además de los enlaces rotos, el validador rechaza:

- respuestas que no cambian nada y marcas que nadie consulta;
- conversaciones a las que no se puede llegar;
- frases que no caben en un bocadillo de 180 caracteres;
- efectos inmediatos que dependen de algo oculto, porque se lo contarían al jugador. Lo oculto solo puede decidir qué ocurrirá más tarde.
