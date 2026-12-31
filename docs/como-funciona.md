# Cómo funciona el juego

> Este documento desvela las causas. Si quieres jugar sin saberlas, no sigas.

## Un turno

1. Repartes tareas. Cada persona hace una cosa a la vez.
2. Pulsas «Adelante» y el reloj salta hasta lo primero que ocurra.
3. Miras qué ha cambiado y vuelves a decidir.

El reloj del juego nunca corre en tiempo real. Tú puedes ayudar a una persona: a lo que le queda se le resta un 25 %.

## Causas

El primer síntoma es siempre el mismo. Lo que arregla una causa puede empeorar otra.

| Causa                 | Cómo empeora                   | Qué la para                      | Cómo se recupera             |
| --------------------- | ------------------------------ | -------------------------------- | ---------------------------- |
| Secuestro de archivos | 14 puntos de alcance por hora  | Aislar la red                    | Restaurar las copias         |
| Correo suplantado     | 8 puntos por hora, en silencio | Cerrar sesiones y cambiar claves | Reconectar los pedidos       |
| Fallo del proveedor   | No empeora                     | Nada: no es un ataque            | Volver a la versión anterior |
| Despiste interno      | 5 puntos por hora              | Cerrar los enlaces públicos      | Corregir los permisos        |
| Cuenta olvidada       | 10 puntos por hora             | Bloquear las cuentas antiguas    | Restaurar las copias         |

Las cinco salen con la misma probabilidad.

## Pistas

Hay 12 pistas en siete sitios. Cada una tiene una probabilidad distinta de aparecer según la causa, así que ninguna es concluyente sola. No encontrarla también informa.

La pizarra calcula qué causa encaja mejor solo con lo que el jugador ya ha encontrado o descartado. Una pista perdida no cuenta ni a favor ni en contra.

## Tres reglas que importan

- **La prisa borra pruebas.** Reiniciar destruye las pistas frágiles si no se han copiado antes.
- **Recuperar sin contener no sirve.** El problema vuelve y el daño aumenta.
- **Volver a conectar la red antes de tiempo reabre el ataque.**

## Coste

3.500 € por hora de servicio completo perdido y 700 € por punto de alcance. El daño anterior a las 9:07 no cuenta. Cerrar el incidente sin resolverlo cobra también el resto del día.

Servicio disponible: 60 % con el fallo, 25 % con la red aislada, 15 puntos más si se trabaja en papel y 100 % al recuperarlo.

## Conversaciones

Hay gente que viene a hablar contigo y conversaciones que empiezas tú. Hablar cuesta minutos y, mientras tanto, el resto sigue trabajando. No puedes hablar mientras ayudas a alguien.

- **Quien espera demasiado actúa por su cuenta.** Si nadie contesta a Paco, reinicia.
- **Lo que alguien vio es verdad; lo que supone es un rumor.** Un rumor aparece en la pizarra, pero no cuenta hasta comprobarlo.
- **Una promesa tiene hora.** Dar noticias a tiempo la cumple. Prometer que estará arreglado obliga a arreglarlo.

## Confianza

Dirección, plantilla y clientes empiezan en 50 sobre 100. El jugador no ve el número, solo si están mal, regular o bien.

Una promesa cumplida suma 8 y una rota resta 15. A partir de 90 minutos sin noticias, dirección pierde 4 puntos cada media hora. Si llega a cero, otra persona toma el mando y la partida termina.

Una frase puede costar dinero de golpe. Si el correo está suplantado y se deja salir el pago de la una, se pierden 38.000 €, o 12.000 € si se avisa al banco en cuanto se descubre.

## Cuando ya funciona

Recuperar el servicio no termina el día. Quien se queda puede contar qué ha pasado, repasarlo con el equipo y revisar si hay que avisar a alguien. No es obligatorio: el botón de cerrar está desde el principio.

## Las cinco notas

Cada una va de «mal» a «muy bien» y se explica con lo que ocurrió. No hay nota media.

| Nota         | Qué mira                                                            |
| ------------ | ------------------------------------------------------------------- |
| Contención   | Cuánto tardó en pararse. Si no había ataque, cuánto se aisló de más |
| Continuidad  | Horas de trabajo perdidas                                           |
| Comunicación | Promesas rotas, silencios y gente sin respuesta                     |
| Pruebas      | Si se copiaron, se dejaron como estaban o se borraron               |
| Personas     | Confianza de la plantilla y si alguien acaba agotado                |

## Donde se torció

El final elige hasta tres giros del día y sigue hacia atrás lo que los provocó hasta la decisión del jugador. Desde ahí se puede volver a ese momento y decidir otra cosa. «¿Y si…?» juega el mismo martes de otras tres maneras para comparar.

## Para quien empieza

Antes de entrar se explica el objetivo, los turnos y quién es quién. Durante la partida, una pista dice qué hacer ahora y por qué, y la guía completa está siempre en «Ayuda». Las pistas se pueden quitar y se recuerda la preferencia.

Las pistas salen de `src/interfaz/consejos.ts` y solo ven lo mismo que el jugador, así que pueden equivocarse. Una prueba juega 1.500 martes siguiéndolas al pie de la letra: arregla más del 93 % con cualquier causa. Qué contestar a la gente lo decide siempre quien juega.
