# Guion

> Generado con `pnpm guion`. Los cambios se hacen en `src/contenido/datos/conversaciones/`.

## Lola, soporte

### lola.aviso

**Lola:** En almacén no se abren los pedidos. Seguro que no es nada.

| Respuesta                                         | Min | Qué cambia                                                                           |
| ------------------------------------------------- | --- | ------------------------------------------------------------------------------------ |
| ¿Desde cuándo? ¿Y les pasa a todos?               | 5   | plantilla +4 · rumor: una versión nueva instalada anoche · sigue «lola.desde_cuando» |
| Vamos a tratarlo como un incidente. Avisa a Iker. | 2   | plantilla +6 · cansancio de Iker +5                                                  |
| Diles que en media hora está.                     | 1   | **promesa** a plantilla: recuperado en 30 min                                        |

### lola.desde_cuando

**Lola:** Desde que abrieron. Y ayer iba lento, pero ayer iba lento todo, hasta la cafetera.

_continúa otra_

| Respuesta                                               | Min | Qué cambia                  |
| ------------------------------------------------------- | --- | --------------------------- |
| Apúntalo todo con la hora, aunque parezca una tontería. | 3   | se recordará · plantilla +3 |
| ¿Y por qué no se avisó ayer?                            | 3   | plantilla −8 · se recordará |

### lola.paco

**Lola:** Paco, el de almacén, dice que va a reiniciar los equipos del muelle. Por si acaso.

_desde las 9:20 · si no contestas en 15 min: **borra pruebas**_

| Respuesta                                    | Min | Qué cambia                                            |
| -------------------------------------------- | --- | ----------------------------------------------------- |
| Que no toque nada. ¿Qué sale en la pantalla? | 6   | pista: archivos con una extensión rara · plantilla +3 |
| Que no toque nada. Luego voy a verlo.        | 2   | **promesa** a plantilla: noticias en 90 min           |
| Vale, que reinicie.                          | 1   | **borra pruebas** · plantilla +2                      |

### lola.albaranes

**Lola:** El camión sale a las dos y no hay albaranes. Tengo bolígrafos, eso sí.

_desde las 12:15 · hasta las 13:45 · no está recuperado · no se trabaja en papel_

| Respuesta                                   | Min | Qué cambia                                                 |
| ------------------------------------------- | --- | ---------------------------------------------------------- |
| Pues a mano. Pide ayuda a quien esté libre. | 5   | se trabaja en papel · plantilla +5 · cansancio de Lola +10 |
| Llama al transportista y pide que espere.   | 10  | clientes −4 · plantilla +3                                 |
| Estará arreglado antes de las dos.          | 1   | **promesa** a clientes: recuperado a las 14:00             |

### lola.cansancio

**Lola:** Iker lleva desde las nueve sin levantarse. He contado cuatro cafés y ningún bocadillo.

_desde las 15:30 · no está recuperado_

| Respuesta                                     | Min | Qué cambia                                                   |
| --------------------------------------------- | --- | ------------------------------------------------------------ |
| Que pare media hora. Yo me quedo con lo suyo. | 15  | cansancio de Iker −30 · plantilla +8                         |
| Pide comida para todos. Pago yo.              | 5   | cansancio de Iker −12 · cansancio de Lola −12 · plantilla +5 |
| Ahora no podemos parar.                       | 1   | cansancio de Iker +15 · plantilla −10                        |

### plantilla.noticias

**Lola:** ¿Qué le digo a la gente? Me preguntan cada vez que voy a por agua.

_la empiezas tú · desde las 9:30_

| Respuesta                                         | Min | Qué cambia                         |
| ------------------------------------------------- | --- | ---------------------------------- |
| Qué sabemos, qué no y qué pueden seguir haciendo. | 8   | informa a plantilla · plantilla +4 |
| Que estamos en ello.                              | 2   | informa a plantilla · plantilla −2 |

### lola.lista

**Lola:** He hecho la lista que pediste. Hay una cosa de anoche que igual te interesa.

_desde las 11:10 · según lo que respondiste antes (apunta todo) · no está recuperado_

| Respuesta          | Min | Qué cambia                                               |
| ------------------ | --- | -------------------------------------------------------- |
| Enséñamela.        | 5   | pista: una versión nueva instalada anoche · plantilla +5 |
| Déjala en mi mesa. | 1   | plantilla −5                                             |

### lola.se_calla

**Lola:** Hay un cliente quejándose desde las nueve. No sabía si querías saberlo.

_desde las 11:10 · según lo que respondiste antes (lola molesta) · no está recuperado_

| Respuesta                                                | Min | Qué cambia                                                                 |
| -------------------------------------------------------- | --- | -------------------------------------------------------------------------- |
| Siempre quiero saberlo. Y antes he sido injusto contigo. | 5   | pista: un cliente vio datos que no eran suyos · plantilla +10              |
| ¿Y me lo dices ahora?                                    | 3   | pista: un cliente vio datos que no eran suyos · plantilla −8 · clientes −4 |

### lola.aplauso

**Lola:** En almacén han aplaudido. Paco dice que ha sido el reinicio.

_está recuperado_

| Respuesta                                             | Min | Qué cambia                         |
| ----------------------------------------------------- | --- | ---------------------------------- |
| Dile que gracias por avisar pronto. Eso sí que ayudó. | 3   | plantilla +8 · informa a plantilla |
| Paco no ha arreglado nada.                            | 1   | plantilla −8                       |

## Iker, sistemas

### iker.reiniciar

**Iker:** Dame cinco minutos y reinicio el servidor. Nueve de cada diez veces es eso.

_desde las 9:12_

| Respuesta                                            | Min | Qué cambia                               |
| ---------------------------------------------------- | --- | ---------------------------------------- |
| ¿Y la décima?                                        | 4   | plantilla +2 · sigue «iker.decima»       |
| Antes de tocar nada, guarda una copia de lo que hay. | 12  | guarda las pruebas · plantilla +3        |
| Venga, reinicia.                                     | 1   | **borra pruebas** · cansancio de Iker +5 |

### iker.decima

**Iker:** La décima borras justo lo que te habría dicho qué pasaba. Vale, no reinicio.

_continúa otra_

| Respuesta                                             | Min | Qué cambia                   |
| ----------------------------------------------------- | --- | ---------------------------- |
| Mira los accesos de esta noche, a ver qué te cuentan. | 2   | rumor: entradas de madrugada |
| Haz lo que veas, pero ve contándomelo.                | 1   | plantilla +4                 |

### iker.copias

**Iker:** Copias hay, se hacen todas las noches. Probarlas… probarlas es otro tema.

_desde las 10:00 · la copia está sin probar · no está recuperado_

| Respuesta                                   | Min | Qué cambia                               |
| ------------------------------------------- | --- | ---------------------------------------- |
| ¿Cuándo se restauró una por última vez?     | 5   | plantilla +2 · sigue «iker.copias_nunca» |
| En cuanto alguien esté libre, probamos una. | 2   | plantilla +3                             |
| Si se hacen, funcionarán.                   | 1   | se recordará                             |

### iker.recaida

**Iker:** Lo he dejado perfecto y se ha vuelto a romper. Aquí hay alguien más tocando.

_tras una recaída_

| Respuesta                                                                | Min | Qué cambia                                  |
| ------------------------------------------------------------------------ | --- | ------------------------------------------- |
| Lo hemos arreglado sin cerrar la puerta. Primero cortar, luego arreglar. | 5   | plantilla +5 · pista: entradas de madrugada |
| ¿Qué has tocado?                                                         | 5   | plantilla −12 · cansancio de Iker +10       |
| Repítelo. A la segunda irá.                                              | 1   | cansancio de Iker +10 · plantilla −4        |

### iker.copias_nunca

**Iker:** Restaurar, lo que se dice restaurar… El informe sale en verde. Eso cuenta, ¿no?

_continúa otra_

| Respuesta                                                             | Min | Qué cambia                          |
| --------------------------------------------------------------------- | --- | ----------------------------------- |
| Verde significa que se copia, no que se pueda usar. Hay que probarla. | 3   | plantilla +3 · cansancio de Iker +3 |
| Confiemos en el verde.                                                | 1   | se recordará                        |

### iker.copia_mala

**Iker:** La copia de anoche no abre. Voy a por la anterior. Hora y media más.

_si la copia falla · según lo que respondiste antes (fe en las copias)_

| Respuesta                                      | Min | Qué cambia                            |
| ---------------------------------------------- | --- | ------------------------------------- |
| Culpa mía, había que probarla. ¿Qué necesitas? | 3   | plantilla +8 · cansancio de Iker −8   |
| ¿No me dijiste que se hacían bien?             | 3   | plantilla −12 · cansancio de Iker +10 |

### iker.que_apuntamos

**Iker:** Funciona. ¿Nos vamos a casa o apuntamos cómo hemos llegado hasta aquí?

_después de «nuria.ya_esta»_

| Respuesta                                                   | Min | Qué cambia                                          |
| ----------------------------------------------------------- | --- | --------------------------------------------------- |
| Media hora los tres, sin culpables, mientras nos acordamos. | 30  | se recordará · plantilla +6 · dirección +4          |
| Vete a casa. Lo escribo yo y lo repasáis mañana.            | 15  | se recordará · cansancio de Iker −25 · plantilla +5 |
| Mañana. Si nos acordamos.                                   | 1   | cansancio de Iker −10                               |

## Nuria, dirección

### nuria.cuanto_falta

**Nuria:** Me ha llegado por tres sitios distintos. ¿Es grave? ¿Cuánto falta?

_desde las 9:50 · no está recuperado · si no contestas en 25 min: dirección −8_

| Respuesta                                                                 | Min | Qué cambia                                                                                                            |
| ------------------------------------------------------------------------- | --- | --------------------------------------------------------------------------------------------------------------------- |
| Aún no sé qué es. Te digo qué sabemos, qué no y cuándo vuelvo a contarte. | 10  | informa a dirección · dirección +10 · **promesa** a dirección: noticias en 90 min                                     |
| Una hora.                                                                 | 1   | informa a dirección · dirección +6 · **promesa** a dirección: recuperado en 60 min                                    |
| Está controlado.                                                          | 1   | informa a dirección · dirección +8 · si no: el problema está contenido, 100 min después: «nuria.no_estaba_controlado» |
| Ahora no puedo hablar.                                                    | 1   | dirección −12                                                                                                         |

### nuria.no_estaba_controlado

**Nuria:** Me dijiste que estaba controlado y tengo a media oficina mirando la pared.

_continúa otra · no está recuperado_

| Respuesta                                       | Min | Qué cambia                         |
| ----------------------------------------------- | --- | ---------------------------------- |
| Me precipité. Esto es lo que sabemos de verdad. | 8   | informa a dirección · dirección −6 |
| Y lo está. Son flecos.                          | 1   | dirección −24                      |

### nuria.comunicado

**Nuria:** Necesito una frase para los clientes. Una. Que sea verdad y que no asuste.

_desde las 10:40 · no está recuperado · si no contestas en 40 min: dirección −5, 90 min después: «nuria.lo_cuenta_otro»_

| Respuesta                                                             | Min | Qué cambia                                                                      |
| --------------------------------------------------------------------- | --- | ------------------------------------------------------------------------------- |
| «Hay una incidencia, servimos a mano y daremos noticias a las 13:00». | 8   | informa a clientes · clientes +8 · **promesa** a clientes: noticias a las 13:00 |
| «Mantenimiento programado».                                           | 3   | informa a clientes · 150 min después: «nuria.mentira»                           |
| Mejor no digamos nada todavía.                                        | 1   | dirección −3 · 120 min después: «nuria.lo_cuenta_otro»                          |

### nuria.mentira

**Nuria:** Un cliente pregunta por qué el mantenimiento programado no estaba programado.

_continúa otra_

| Respuesta                                | Min | Qué cambia                                      |
| ---------------------------------------- | --- | ----------------------------------------------- |
| Llamémosle y contémosle la verdad.       | 15  | informa a clientes · clientes −6 · dirección +4 |
| Dile que fue un despiste del calendario. | 2   | clientes −20                                    |

### nuria.lo_cuenta_otro

**Nuria:** Lo están comentando en redes. Según ellos, hemos cerrado.

_continúa otra_

| Respuesta                                                 | Min | Qué cambia                       |
| --------------------------------------------------------- | --- | -------------------------------- |
| Publicamos ya qué pasa y cómo hacer pedidos por teléfono. | 10  | informa a clientes · clientes −4 |
| No entremos. Mañana no se acuerda nadie.                  | 1   | clientes −16                     |

### nuria.promesa_rota

**Nuria:** Me dijiste una hora y ha pasado. No me importa que tarde, me importa enterarme.

_si se rompe una promesa a dirección_

| Respuesta                                                              | Min | Qué cambia                                                                       |
| ---------------------------------------------------------------------- | --- | -------------------------------------------------------------------------------- |
| Tienes razón. Desde ahora, noticias cada hora y media, haya o no haya. | 5   | informa a dirección · dirección +6 · **promesa** a dirección: noticias en 90 min |
| Estas cosas no se pueden calcular.                                     | 2   | dirección −8                                                                     |

### direccion.noticias

**Nuria:** Dime. Y dímelo como se lo dirías a alguien que no sabe qué es un servidor.

_la empiezas tú · desde las 9:50 · después de «nuria.cuanto_falta»_

| Respuesta                                          | Min | Qué cambia                         |
| -------------------------------------------------- | --- | ---------------------------------- |
| Qué sabemos, qué hemos hecho y qué necesito de ti. | 10  | informa a dirección · dirección +3 |
| Seguimos igual, pero quería que lo supieras.       | 4   | informa a dirección                |

### clientes.noticias

**Nuria:** ¿Qué les contamos ahora a los clientes?

_la empiezas tú · después de «nuria.comunicado»_

| Respuesta                                                   | Min | Qué cambia                       |
| ----------------------------------------------------------- | --- | -------------------------------- |
| Lo que ya funciona, lo que no y cuándo volvemos a escribir. | 8   | informa a clientes · clientes +3 |
| Que seguimos en ello.                                       | 3   | informa a clientes               |

### nuria.ya_esta

**Nuria:** ¿Ya está? ¿Puedo escribir a los clientes que todo ha vuelto a la normalidad?

_después de «lola.aplauso»_

| Respuesta                                                       | Min | Qué cambia                                                            |
| --------------------------------------------------------------- | --- | --------------------------------------------------------------------- |
| Funciona. Diles eso, y que mañana les contaremos qué ha pasado. | 8   | informa a clientes · informa a dirección · clientes +8 · dirección +6 |
| Sí, escríbeles que ha sido una tontería.                        | 2   | informa a clientes · informa a dirección · clientes −6                |
| Espera a que lo confirme del todo.                              | 1   | informa a dirección · dirección +1                                    |

### nuria.datos

**Nuria:** Una última cosa. ¿Han salido datos de alguien? ¿Hay que avisar a alguien?

_después de «iker.que_apuntamos»_

| Respuesta                                                                            | Min | Qué cambia                                |
| ------------------------------------------------------------------------------------ | --- | ----------------------------------------- |
| Lo reviso ahora. Si hay riesgo para las personas, tenemos 72 horas para notificarlo. | 20  | se recordará · dirección +6 · clientes +4 |
| No creo.                                                                             | 1   | dirección −4                              |

### nuria.gracias

**Nuria:** He leído lo vuestro de un tirón y lo he entendido. Eso no me pasa nunca.

_según lo que respondiste antes (repaso) · según lo que respondiste antes (datos revisados)_

| Respuesta                                                         | Min | Qué cambia                  |
| ----------------------------------------------------------------- | --- | --------------------------- |
| Entonces apunta lo que nos falta, que mañana te pido presupuesto. | 5   | dirección +8                |
| Gracias. Ha sido el equipo.                                       | 2   | plantilla +8 · dirección +3 |

## Ramón, finanzas

### ramon.pago

**Ramón:** A la una sale un pago de 38.000 €. El proveedor nos cambió la cuenta por correo.

_desde las 12:25 · hasta las 13:00 · no está recuperado · si no contestas en 25 min: dirección −1, si la causa es: correo, 80 min después: «ramon.no_era»_

| Respuesta                                                   | Min | Qué cambia                                                            |
| ----------------------------------------------------------- | --- | --------------------------------------------------------------------- |
| Páralo y llámales al teléfono de siempre, no al del correo. | 8   | pista: una factura con otra cuenta bancaria · dirección +4            |
| Si está aprobado, adelante.                                 | 1   | dirección +1 · si la causa es: correo, 95 min después: «ramon.no_era» |

### ramon.no_era

**Ramón:** El proveedor dice que no ha cambiado de cuenta. Que nunca ha cambiado de cuenta.

_continúa otra_

| Respuesta                                             | Min | Qué cambia                                                            |
| ----------------------------------------------------- | --- | --------------------------------------------------------------------- |
| Llama al banco ahora mismo. Yo pongo la denuncia.     | 20  | **se pierden 12.000 €** · pista: una factura con otra cuenta bancaria |
| Espera, vamos a asegurarnos antes de alarmar a nadie. | 5   | **se pierden 38.000 €** · dirección −12                               |

## Íñigo, personas

### inigo.baja

**Íñigo:** Una tontería. Marcos se fue hace tres semanas. ¿Eso había que decíroslo?

_desde las 11:30 · no está recuperado_

| Respuesta                                                     | Min | Qué cambia                                                        |
| ------------------------------------------------------------- | --- | ----------------------------------------------------------------- |
| Sí. ¿Me ayudas a ver si su cuenta se ha usado desde entonces? | 10  | pista: actividad de alguien que ya no trabaja aquí · plantilla +4 |
| Sí, el mismo día. Luego lo hablamos.                          | 2   | rumor: actividad de alguien que ya no trabaja aquí                |
| ¿Tres semanas? ¿En serio?                                     | 2   | plantilla −8                                                      |

## Tomás, comercial

### tomas.doce

**Tomás:** Le he dicho a nuestro mejor cliente que a las doce está. Para tranquilizarle.

_desde las 10:20 · no está recuperado_

| Respuesta                                                     | Min | Qué cambia                                                                                     |
| ------------------------------------------------------------- | --- | ---------------------------------------------------------------------------------------------- |
| Llámale y dile que a las doce tendrá noticias, no un milagro. | 5   | informa a clientes · **promesa** a clientes: noticias a las 12:00 · clientes +4                |
| ¿Se ha quejado de algo más?                                   | 7   | pista: un cliente vio datos que no eran suyos · **promesa** a clientes: recuperado a las 12:00 |
| Pues a las doce tendrá que estar.                             | 1   | **promesa** a clientes: recuperado a las 12:00 · clientes +5 · cansancio de Iker +5            |
