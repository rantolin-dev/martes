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

**El código lleva la versión del contenido** (`MARTES-2-4F7K`). Un código de otra versión se rechaza con un aviso en lugar de dar otro martes en silencio.

**El tiempo se calcula minuto a minuto** hasta el siguiente suceso. Son 623 pasos en el peor caso: es más simple que resolver fórmulas y no se nota.

**Repetir es volver a decidir.** La partida guarda sus decisiones. Aplicarlas de nuevo desde el principio da el mismo estado, y de ahí saldrán la partida guardada y el «¿y si…?».

**Los sucesos ocultos se renumeran al enseñarlos.** Un salto en la numeración diría que algo ha pasado sin que el jugador lo vea.

## Equilibrio

`pnpm sim` juega con cinco estrategias que solo usan `ver` y `opciones`, como una persona. Las pruebas comparan sus costes con los del prototipo del diseño, con un margen del 7 %, y exigen que «aislar primero» e «investigar primero» no se separen más de un 15 % de media.

Hay dos diferencias buscadas:

- Reconectar la red cuesta cinco minutos. En el prototipo era gratis.
- En un secuestro, reconectar por un mal diagnóstico reabre el ataque. Sin esos casos, el coste coincide.

## Contenido

Los YAML de `src/contenido/datos/` pasan por dos controles antes de llegar al juego: la forma de cada archivo y que todo lo que se menciona exista. `pnpm contenido` se detiene con la lista completa de errores.

Además de los enlaces rotos, el validador rechaza:

- respuestas que no cambian nada y marcas que nadie consulta;
- conversaciones a las que no se puede llegar;
- frases que no caben en un bocadillo de 180 caracteres;
- efectos inmediatos que dependen de algo oculto, porque se lo contarían al jugador. Lo oculto solo puede decidir qué ocurrirá más tarde.

## Equilibrio con conversaciones

Con 5.000 martes por combinación, contestando a todo el mundo:

- **Las dos formas sensatas quedan cerca.** Aislar primero cuesta 13.300 € de media e investigar primero, 11.700 €. Cada una gana según la causa.
- **Callar sale caro.** En un secuestro, el coste sube de unos 13.100 € a 34.000 €, y en cuatro de cada diez partidas otra persona toma el mando.
- **Las prisas dependen de la suerte.** Reiniciar primero funciona si falla el proveedor. Con el correo suplantado o una cuenta olvidada cuesta más de 45.000 €.

## Partida guardada

Se guardan el código y las decisiones, no el estado. Al volver, el motor las repite. Un guardado estropeado se descarta sin romper nada.

## La oficina

`src/interfaz/escena/` dibuja a 384 × 216 puntos en un `canvas`, con la paleta ENDESGA 32. No hay imágenes: todo son rectángulos. Solo recibe lo que ya sale por `ver`, así que no puede desvelar nada. Las pantallas, las luces, la pizarra, el camión y el cielo cambian con la partida.

El dibujo es decorativo: todo lo que se puede tocar en él tiene su botón debajo. Con movimiento reducido se queda quieto.
