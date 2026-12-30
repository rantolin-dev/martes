import { crearAzar } from './azar.ts';
import { leerCodigo } from './codigo.ts';
import {
  CAUSAS,
  PUBLICOS,
  type Animo,
  type Accion,
  type Causa,
  type CausaId,
  type Condicion,
  type Contenido,
  type Conversacion,
  type Decision,
  type Efecto,
  type EntradaPizarra,
  type Final,
  type Modo,
  type Motivo,
  type Opcion,
  type Pendiente,
  type Partida,
  type PersonaId,
  type Publico,
  type Suceso,
  type Tarea,
  type TipoSuceso,
  type Vista,
} from './tipos.ts';

type DatosSuceso = Partial<Pick<Suceso, 'visible' | 'sobre' | 'quien' | 'respuesta'>>;

export type Motor = {
  /** Prepara el martes que corresponde a un código. Lanza un error si el código no es válido. */
  crearPartida(codigo: string, modo: Modo): Partida;
  /** Qué se puede decidir ahora, cuánto cuesta y, si no se puede, por qué. */
  opciones(p: Partida): Opcion[];
  /** Devuelve una partida nueva; la que recibe no cambia. */
  aplicar(p: Partida, d: Decision): Partida;
  /** Lo que puede enseñar la interfaz. Nada de lo oculto pasa por aquí. */
  ver(p: Partida): Vista;
  /** Reconstruye una partida a partir de sus decisiones. */
  repetir(codigo: string, modo: Modo, decisiones: readonly Decision[]): Partida;
};

export const mismaDecision = (a: Decision, b: Decision): boolean =>
  a.tipo === b.tipo &&
  ('persona' in a ? a.persona : '') === ('persona' in b ? b.persona : '') &&
  ('accion' in a ? a.accion : '') === ('accion' in b ? b.accion : '') &&
  ('causa' in a ? a.causa : '') === ('causa' in b ? b.causa : '') &&
  ('conversacion' in a ? `${a.conversacion}/${a.respuesta}` : '') ===
    ('conversacion' in b ? `${b.conversacion}/${b.respuesta}` : '');

export function crearMotor(contenido: Contenido): Motor {
  const { ajustes } = contenido;
  const acciones = new Map(contenido.acciones.map((a) => [a.id, a]));
  const pistas = new Map(contenido.pistas.map((x) => [x.id, x]));
  const causas = new Map(contenido.causas.map((c) => [c.id, c]));
  const conversaciones = new Map(contenido.conversaciones.map((c) => [c.id, c]));
  const equipo = contenido.personas.filter((x) => x.tareas);

  const obtener = <K, V>(mapa: Map<K, V>, id: K): V => {
    const valor = mapa.get(id);
    if (valor === undefined) throw new Error(`No existe «${String(id)}»`);
    return valor;
  };
  const causaDe = (p: Partida): Causa => obtener(causas, p.oculto.causa);
  const persona = (p: Partida, id: PersonaId) => {
    const estado = p.equipo[id];
    if (!estado) throw new Error(`No existe la persona «${id}»`);
    return estado;
  };

  // --- Registro causal -------------------------------------------------------------------------

  function anotar(p: Partida, tipo: TipoSuceso, porque: number[], datos: DatosSuceso = {}): number {
    const id = p.registro.length;
    p.registro.push({
      id,
      minuto: p.minuto,
      tipo,
      porque: [...new Set(porque)],
      visible: true,
      ...datos,
    });
    return id;
  }
  const ultimo = (p: Partida, ...tipos: TipoSuceso[]): number =>
    p.registro.findLast((s) => tipos.includes(s.tipo))?.id ?? 0;
  /** El jugador decide a partir de lo último que ha visto. */
  const ultimoVisible = (p: Partida): number => p.registro.findLast((s) => s.visible)?.id ?? 0;

  // --- Servicio y daño -------------------------------------------------------------------------

  function servicio(p: Partida): number {
    if (p.recuperado) return 100;
    const base = p.aislada ? ajustes.servicioAislado : ajustes.servicioConFallo;
    return Math.min(100, base + (p.enPapel ? ajustes.servicioEnPapel : 0));
  }

  function subirAlcance(p: Partida, puntos: number, porque: number[]): void {
    const antes = p.oculto.alcance;
    const despues = Math.min(100, antes + puntos);
    p.oculto.alcance = despues;
    p.oculto.coste.alcance += (despues - antes) * ajustes.eurosPunto;
    // Para la caja negra basta con saber cuándo cruza cada cuarto.
    if (Math.floor(despues / 25) > Math.floor(antes / 25)) {
      anotar(p, 'alcance_crece', porque, {
        visible: false,
        sobre: String(Math.floor(despues / 25) * 25),
      });
    }
  }

  /** Un minuto de daño, servicio y cansancio. No abre ni termina nada. */
  function pasaUnMinuto(p: Partida): void {
    p.minuto += 1;
    p.oculto.coste.servicio += ((100 - servicio(p)) / 100) * (ajustes.eurosHora / 60);
    const { empeora } = causaDe(p);
    if (!p.oculto.contenido && empeora > 0) {
      subirAlcance(p, empeora / 60, [ultimo(p, 'aviso_inicial', 'reabierto', 'recaida')]);
    }
    const { cansancio } = ajustes;
    for (const estado of Object.values(p.equipo)) {
      const cambio = estado.tarea ? cansancio.porHora : -cansancio.descansoPorHora;
      estado.cansancio = Math.max(0, Math.min(100, estado.cansancio + cambio / 60));
    }
  }

  // --- Efectos de las acciones -----------------------------------------------------------------

  function buscar(p: Partida, ids: string[], quien: PersonaId, tarea: number): void {
    for (const id of ids) {
      // Lo que ya se sabe no se pierde por volver a mirar.
      if (p.pizarra.some((e) => e.pista === id && e.estado !== 'rumor' && e.estado !== 'perdida')) {
        continue;
      }
      const pista = obtener(pistas, id);
      const previa = p.pizarra.findIndex((e) => e.pista === id);
      if (previa >= 0) p.pizarra.splice(previa, 1);
      const perdida = pista.fragil && p.pruebas === 'borradas';
      const estado: EntradaPizarra['estado'] = perdida
        ? 'perdida'
        : p.oculto.pistas[id]
          ? 'hallada'
          : 'descartada';
      const porque = perdida ? [tarea, ultimo(p, 'pruebas_borradas')] : [tarea];
      const suceso = anotar(p, `pista_${estado}`, porque, { sobre: id, quien });
      p.pizarra.push({ pista: id, estado, suceso });
    }
  }

  function copiarPruebas(p: Partida, porque: number, quien: PersonaId): void {
    if (p.pruebas === 'intactas') p.pruebas = 'copiadas';
    anotar(p, 'pruebas_copiadas', [porque], { quien });
  }

  function pasarAPapel(p: Partida, porque: number, quien: PersonaId): void {
    if (p.enPapel || p.recuperado) return;
    p.enPapel = true;
    anotar(p, 'en_papel', [porque], { quien });
  }

  function borrarPruebas(p: Partida, porque: number, quien: PersonaId): void {
    if (p.pruebas !== 'intactas') return;
    p.pruebas = 'borradas';
    anotar(p, 'pruebas_borradas', [porque], { visible: false, quien });
  }

  function reparar(p: Partida, accion: Accion, quien: PersonaId, tarea: number): void {
    const causa = causaDe(p);
    const datos = { sobre: accion.id, quien };
    if (causa.repara !== accion.id) {
      anotar(p, 'sin_efecto', [tarea], datos);
      return;
    }
    if (!p.oculto.contenido) {
      // Se arregla lo que se ve, pero quien lo rompió sigue dentro.
      const recaida = anotar(p, 'recaida', [tarea, ultimo(p, 'aviso_inicial', 'reabierto')], datos);
      subirAlcance(p, ajustes.alcancePorRecaida, [recaida]);
      return;
    }
    p.recuperado = true;
    p.aislada = false;
    p.enPapel = false;
    anotar(p, 'recuperado', [tarea], datos);
  }

  function terminarTarea(p: Partida, quien: PersonaId, tarea: Tarea): void {
    const accion = obtener(acciones, tarea.accion);
    const { efecto } = accion;
    const estado = persona(p, quien);

    // La copia nunca se había probado: se descubre al ir a usarla.
    const sorpresa =
      efecto.tipo === 'reparar' &&
      efecto.usaCopia &&
      p.oculto.copiaMala &&
      p.copia === 'sin_probar';
    if (sorpresa) {
      p.copia = 'mala';
      const suceso = anotar(p, 'copia_defectuosa', [tarea.suceso], { quien });
      estado.tarea = { ...tarea, hasta: p.minuto + ajustes.minutosCopiaMala, suceso };
      return;
    }

    delete estado.tarea;
    if (p.ayudando === quien) delete p.ayudando;
    if (!p.hechas.includes(accion.id)) p.hechas.push(accion.id);
    const fin = anotar(p, 'tarea_termina', [tarea.suceso], { sobre: accion.id, quien });

    switch (efecto.tipo) {
      case 'buscar':
        buscar(p, efecto.pistas, quien, fin);
        break;
      case 'copiar_pruebas':
        copiarPruebas(p, fin, quien);
        break;
      case 'medida':
        if (efecto.aisla) {
          p.aislada = true;
          anotar(p, 'red_aislada', [fin], { quien });
        }
        if (!p.oculto.contenido && causaDe(p).detienen.includes(accion.id)) {
          p.oculto.contenido = true;
          anotar(p, 'contenido', [fin], { visible: false, sobre: accion.id });
        }
        break;
      case 'reconectar': {
        p.aislada = false;
        const reconexion = anotar(p, 'red_reconectada', [fin], { quien });
        const dependiaDeAislar = causaDe(p).detienen.some((id) => {
          const medida = obtener(acciones, id).efecto;
          return medida.tipo === 'medida' && medida.aisla;
        });
        if (!p.recuperado && dependiaDeAislar && p.oculto.contenido) {
          p.oculto.contenido = false;
          anotar(p, 'reabierto', [reconexion], { visible: false });
        }
        break;
      }
      case 'reiniciar':
        borrarPruebas(p, fin, quien);
        anotar(p, 'sin_efecto', [fin], { sobre: accion.id, quien });
        break;
      case 'probar_copia':
        p.copia = p.oculto.copiaMala ? 'mala' : 'buena';
        anotar(p, 'copia_probada', [fin], { sobre: p.copia, quien });
        break;
      case 'papel':
        pasarAPapel(p, fin, quien);
        break;
      case 'reparar':
        reparar(p, accion, quien, fin);
        break;
    }
  }

  // --- Confianza y promesas --------------------------------------------------------------------

  function mover(p: Partida, quien: Publico, suma: number): void {
    p.confianza[quien] = Math.max(0, Math.min(100, p.confianza[quien] + suma));
  }

  /** Dar noticias cumple las promesas pendientes de darlas y calma a quien esperaba. */
  function informar(p: Partida, quien: Publico, porque: number): void {
    p.informado[quien] = p.minuto;
    const suceso = anotar(p, 'informado', [porque], { sobre: quien });
    for (const x of p.promesas) {
      if (x.a === quien && x.que === 'noticias' && x.cumplida === undefined)
        cumplir(p, x, true, suceso);
    }
  }

  function cumplir(
    p: Partida,
    x: Partida['promesas'][number],
    cumplida: boolean,
    porque: number,
  ): void {
    x.cumplida = cumplida;
    const { promesaCumplida, promesaRota } = ajustes.confianza;
    mover(p, x.a, cumplida ? promesaCumplida : promesaRota);
    anotar(p, cumplida ? 'promesa_cumplida' : 'promesa_rota', [x.suceso, porque], { sobre: x.a });
  }

  /** Sin noticias, dirección imagina lo peor. */
  function pesarSilencio(p: Partida): void {
    const { tras, cada, resta } = ajustes.confianza.silencio;
    const callado = p.minuto - (p.informado.direccion ?? ajustes.inicio);
    if (p.recuperado || resta === 0 || callado < tras || (callado - tras) % cada !== 0) return;
    mover(p, 'direccion', -resta);
    anotar(p, 'silencio', [informadoPorUltimaVez(p)], { visible: false, sobre: 'direccion' });
  }
  const informadoPorUltimaVez = (p: Partida): number =>
    p.registro.findLast((x) => x.tipo === 'informado' && x.sobre === 'direccion')?.id ?? 0;

  // --- Conversaciones --------------------------------------------------------------------------

  function cumple(p: Partida, x: Condicion): boolean {
    if ('no' in x) return !cumple(p, x.no);
    if ('visto' in x) return p.registro.some((e) => e.tipo === x.visto);
    if ('hablado' in x) {
      return p.registro.some((e) => e.tipo === 'conversacion' && e.sobre === x.hablado);
    }
    if ('hallada' in x) {
      return p.pizarra.some((e) => e.pista === x.hallada && e.estado === 'hallada');
    }
    if ('marca' in x) return p.marcas.includes(x.marca);
    if ('rota' in x) return p.promesas.some((y) => y.a === x.rota && y.cumplida === false);
    if ('oculto' in x) return p.oculto.contenido;
    if ('causa' in x) return p.oculto.causa === x.causa;
    if ('confianza' in x) {
      const valor = p.confianza[x.confianza.quien];
      return (
        valor < (x.confianza.menos_de ?? Infinity) && valor > (x.confianza.mas_de ?? -Infinity)
      );
    }
    switch (x.estado) {
      case 'recuperado':
        return p.recuperado;
      case 'aislada':
        return p.aislada;
      case 'en_papel':
        return p.enPapel;
      case 'copia_sin_probar':
        return p.copia === 'sin_probar';
    }
  }

  /** El suceso que ha hecho que alguien quiera hablar, para que la caja negra lo pueda contar. */
  function motivoDe(p: Partida, conv: Conversacion): number {
    const sucesos = conv.cuando.si.map((x) => {
      if ('visto' in x) return ultimo(p, x.visto);
      if ('hablado' in x) {
        return (
          p.registro.findLast((e) => e.tipo === 'conversacion' && e.sobre === x.hablado)?.id ?? 0
        );
      }
      if ('hallada' in x) return p.pizarra.find((e) => e.pista === x.hallada)?.suceso ?? 0;
      if ('rota' in x) {
        return p.registro.findLast((e) => e.tipo === 'promesa_rota' && e.sobre === x.rota)?.id ?? 0;
      }
      return 0;
    });
    return Math.max(0, ...sucesos);
  }

  const enPlazo = (p: Partida, { cuando }: Conversacion): boolean =>
    p.minuto >= (cuando.desde ?? 0) &&
    p.minuto < (cuando.hasta ?? Infinity) &&
    cuando.si.every((x) => cumple(p, x));

  function abrir(p: Partida, conv: Conversacion, porque: number): void {
    const suceso = anotar(p, 'quiere_hablar', [porque], { sobre: conv.id, quien: conv.con });
    if (!p.abiertas.includes(conv.id)) p.abiertas.push(conv.id);
    const pendiente: Pendiente = { conversacion: conv.id, suceso };
    if (conv.espera) pendiente.caduca = p.minuto + conv.espera.minutos;
    p.pendientes.push(pendiente);
  }

  /** Abre lo que toque y cierra lo que se ha dejado sin contestar. */
  function atender(p: Partida): boolean {
    let algo = false;
    // Lo que ya no viene a cuento se retira solo: nadie pregunta cuánto falta si ya funciona.
    p.pendientes = p.pendientes.filter((x) =>
      obtener(conversaciones, x.conversacion).cuando.si.every((y) => cumple(p, y)),
    );
    for (const x of p.pendientes.filter((y) => (y.caduca ?? Infinity) <= p.minuto)) {
      const conv = obtener(conversaciones, x.conversacion);
      p.pendientes = p.pendientes.filter((y) => y !== x);
      const suceso = anotar(p, 'sin_respuesta', [x.suceso], { sobre: conv.id, quien: conv.con });
      aplicarEfectos(p, conv.espera?.efectos ?? [], conv, suceso);
      algo = true;
    }
    for (const conv of contenido.conversaciones) {
      if (conv.inicia !== 'ellos' || conv.solo_enlazada || p.abiertas.includes(conv.id)) continue;
      if (!enPlazo(p, conv)) continue;
      abrir(p, conv, motivoDe(p, conv));
      algo = true;
    }
    return algo;
  }

  function aplicarEfectos(
    p: Partida,
    efectos: readonly Efecto[],
    conv: Conversacion,
    porque: number,
  ): void {
    for (const x of efectos) {
      if ('confianza' in x) mover(p, x.confianza.quien, x.confianza.suma);
      else if ('cansancio' in x) {
        const estado = persona(p, x.cansancio.quien);
        estado.cansancio = Math.max(0, Math.min(100, estado.cansancio + x.cansancio.suma));
      } else if ('informa' in x) informar(p, x.informa, porque);
      else if ('marca' in x) {
        if (!p.marcas.includes(x.marca)) p.marcas.push(x.marca);
      } else if ('borra_pruebas' in x) borrarPruebas(p, porque, conv.con);
      else if ('copia_pruebas' in x) copiarPruebas(p, porque, conv.con);
      else if ('en_papel' in x) pasarAPapel(p, porque, conv.con);
      else if ('perdida' in x) {
        p.oculto.coste.otros += x.perdida;
        anotar(p, 'perdida', [porque], { sobre: String(x.perdida), quien: conv.con });
      } else if ('promesa' in x) {
        const { a, que, hora, en } = x.promesa;
        const suceso = anotar(p, 'promesa', [porque], { sobre: a, quien: conv.con });
        const vence = Math.min(ajustes.fin, Math.max(p.minuto + 1, hora ?? p.minuto + (en ?? 0)));
        p.promesas.push({ a, que, hecha: p.minuto, vence, suceso });
        p.agenda.push({ minuto: vence, tipo: 'promesa', indice: p.promesas.length - 1 });
      } else if ('programar' in x) {
        const { conversacion: id, en } = x.programar;
        p.agenda.push({ minuto: p.minuto + en, tipo: 'conversacion', id, porque });
      } else if ('pista' in x) {
        const { id, fuente } = x.pista;
        if (fuente === 'vio') buscar(p, [id], conv.con, porque);
        else if (!p.pizarra.some((e) => e.pista === id)) {
          const suceso = anotar(p, 'rumor', [porque], { sobre: id, quien: conv.con });
          p.pizarra.push({ pista: id, estado: 'rumor', suceso });
        }
      } else aplicarEfectos(p, cumple(p, x.si) ? x.entonces : (x.si_no ?? []), conv, porque);
    }
  }

  // --- Tiempo ----------------------------------------------------------------------------------

  function cumplirAgenda(p: Partida): boolean {
    const toca = p.agenda.filter((a) => a.minuto <= p.minuto);
    if (!toca.length) return false;
    p.agenda = p.agenda.filter((a) => a.minuto > p.minuto);
    let algo = false;
    for (const cita of toca) {
      if (cita.tipo === 'camion') {
        const bastante = servicio(p) >= ajustes.camion.servicioMinimo;
        const porque = bastante
          ? [ultimo(p, 'recuperado', 'en_papel')]
          : [ultimo(p, 'aviso_inicial', 'red_aislada', 'recaida')];
        anotar(p, bastante ? 'camion_cargado' : 'camion_vacio', porque);
        algo = true;
      } else if (cita.tipo === 'conversacion') {
        const conv = obtener(conversaciones, cita.id);
        // Puede que ya no tenga sentido: por ejemplo, reclamar algo que se ha resuelto.
        if (!enPlazo(p, conv) || p.pendientes.some((x) => x.conversacion === conv.id)) continue;
        abrir(p, conv, cita.porque);
        algo = true;
      } else {
        const promesa = p.promesas[cita.indice];
        if (!promesa || promesa.cumplida !== undefined) continue;
        cumplir(p, promesa, promesa.que === 'recuperado' && p.recuperado, promesa.suceso);
        algo = true;
      }
    }
    return algo;
  }

  /** Pasa un minuto con todo lo que ocurra en él. Devuelve si el jugador debe saber algo. */
  function vivirMinuto(p: Partida): boolean {
    pasaUnMinuto(p);
    let algo = false;
    for (const [quien, estado] of Object.entries(p.equipo)) {
      if (estado.tarea && estado.tarea.hasta <= p.minuto) {
        terminarTarea(p, quien, estado.tarea);
        algo = true;
      }
    }
    algo = cumplirAgenda(p) || algo;
    pesarSilencio(p);
    algo = atender(p) || algo;
    if (p.confianza.direccion <= 0)
      terminar(p, 'relevo', [ultimo(p, 'silencio', 'promesa_rota', 'conversacion')]);
    else if (p.minuto >= ajustes.fin) terminar(p, 'fin_jornada', [ultimoVisible(p)]);
    return algo || p.fin !== undefined;
  }

  /** Avanza hasta lo primero que ocurra y que el jugador deba saber. */
  function avanzar(p: Partida): void {
    while (!vivirMinuto(p));
  }

  function terminar(p: Partida, motivo: Final['motivo'], porque: number[]): void {
    anotar(p, motivo, porque);
    // Cerrar antes de tiempo no detiene el daño: el resto del día también cuenta.
    while (p.minuto < ajustes.fin) pasaUnMinuto(p);
    const { servicio: porServicio, alcance, otros } = p.oculto.coste;
    p.fin = {
      motivo,
      recuperado: p.recuperado,
      causa: p.oculto.causa,
      acertada: p.causaFijada === p.oculto.causa,
      coste: {
        servicio: Math.round(porServicio),
        alcance: Math.round(alcance),
        otros,
        total: Math.round(porServicio + alcance + otros),
      },
      confianza: { ...p.confianza },
      promesas: {
        cumplidas: p.promesas.filter((x) => x.cumplida).length,
        rotas: p.promesas.filter((x) => x.cumplida === false).length,
      },
    };
  }

  // --- Opciones --------------------------------------------------------------------------------

  function minutosDe(p: Partida, accion: Accion, quien: PersonaId): number {
    const { cansancio } = ajustes;
    // Si ya se sabe que la copia está mal, el tiempo que se enseña es el verdadero.
    const extra =
      accion.efecto.tipo === 'reparar' && accion.efecto.usaCopia && p.copia === 'mala'
        ? ajustes.minutosCopiaMala
        : 0;
    const agotada = persona(p, quien).cansancio > cansancio.limite;
    return Math.round((accion.minutos + extra) * (agotada ? 1 + cansancio.penaliza : 1));
  }

  function impedimento(p: Partida, accion: Accion, quien: PersonaId): Motivo | undefined {
    if (persona(p, quien).tarea) return 'ocupada';
    if (Object.values(p.equipo).some((e) => e.tarea?.accion === accion.id)) return 'en_curso';
    if (accion.efecto.tipo === 'reconectar') return p.aislada ? undefined : 'sin_aislar';
    if (accion.efecto.tipo === 'medida' && accion.efecto.aisla) {
      return p.aislada ? 'ya_hecho' : undefined;
    }
    if (accion.efecto.tipo === 'papel' && p.enPapel) return 'ya_hecho';
    // Buscar dos veces en el mismo sitio no aporta nada; reparar otra vez, sí puede.
    const repetible = accion.efecto.tipo === 'reparar' || accion.efecto.tipo === 'reiniciar';
    return !repetible && p.hechas.includes(accion.id) ? 'ya_hecho' : undefined;
  }

  function opciones(p: Partida): Opcion[] {
    if (p.fin) return [];
    const lista: Opcion[] = [];
    const poner = (decision: Decision, minutos: number, motivo?: Motivo) =>
      lista.push({ decision, minutos, disponible: !motivo, ...(motivo && { motivo }) });

    for (const { id } of equipo) {
      for (const accion of contenido.acciones) {
        if (!accion.puede.includes(id)) continue;
        poner(
          { tipo: 'asignar', persona: id, accion: accion.id },
          minutosDe(p, accion, id),
          impedimento(p, accion, id),
        );
      }
      const { tarea } = persona(p, id);
      poner({ tipo: 'cancelar', persona: id }, 0, tarea ? undefined : 'libre');
      const yaAyudas = p.ayudando !== undefined || tarea?.ayudada;
      poner(
        { tipo: 'ayudar', persona: id },
        0,
        !tarea ? 'libre' : yaAyudas ? 'ya_ayudas' : undefined,
      );
    }
    for (const causa of CAUSAS) {
      poner({ tipo: 'fijar_causa', causa }, 0, p.causaFijada === causa ? 'ya_hecho' : undefined);
    }
    const hablables = [
      ...p.pendientes.map((x) => obtener(conversaciones, x.conversacion)),
      ...contenido.conversaciones.filter(
        (c) =>
          c.inicia === 'jugador' && (c.repetible || !p.abiertas.includes(c.id)) && enPlazo(p, c),
      ),
    ];
    for (const conv of hablables) {
      conv.respuestas.forEach(({ minutos }, respuesta) => {
        poner(
          { tipo: 'hablar', conversacion: conv.id, respuesta },
          minutos,
          p.ayudando === undefined ? undefined : 'ayudando',
        );
      });
    }
    poner({ tipo: 'adelante' }, 0);
    poner({ tipo: 'cerrar' }, 0);
    return lista;
  }

  // --- API -------------------------------------------------------------------------------------

  function crearPartida(texto: string, modo: Modo): Partida {
    const lectura = leerCodigo(texto, contenido.version);
    if (!lectura.ok) throw new Error(`Código no válido: ${lectura.motivo}`);
    const { codigo } = lectura;
    const causa = crearAzar(codigo, 'causa').elegir(contenido.causas);
    const p: Partida = {
      version: contenido.version,
      codigo,
      modo,
      minuto: ajustes.inicio,
      oculto: {
        causa: causa.id,
        // Un hilo por pista: añadir una no cambia las demás.
        pistas: Object.fromEntries(
          contenido.pistas.map((x) => [
            x.id,
            crearAzar(codigo, `pista:${x.id}`).ocurre(x.segun[causa.id]),
          ]),
        ),
        copiaMala: crearAzar(codigo, 'empresa:copia').ocurre(ajustes.probCopiaMala),
        alcance: causa.alcanceInicial,
        contenido: causa.detienen.length === 0,
        coste: { servicio: 0, alcance: 0, otros: 0 },
      },
      recuperado: false,
      aislada: false,
      enPapel: false,
      pruebas: 'intactas',
      copia: 'sin_probar',
      hechas: [],
      equipo: Object.fromEntries(
        equipo.map(({ id }) => [id, { cansancio: ajustes.cansancio.inicial }]),
      ),
      pizarra: [],
      confianza: { direccion: 0, plantilla: 0, clientes: 0 },
      informado: {},
      promesas: [],
      pendientes: [],
      abiertas: [],
      marcas: [],
      agenda: [{ minuto: ajustes.camion.minuto, tipo: 'camion' }],
      decisiones: [],
      registro: [],
    };
    for (const quien of PUBLICOS) p.confianza[quien] = ajustes.confianza.inicial;
    anotar(p, 'aviso_inicial', []);
    atender(p);
    return p;
  }

  function aplicar(previa: Partida, d: Decision): Partida {
    const opcion = opciones(previa).find((o) => mismaDecision(o.decision, d));
    if (!opcion?.disponible) {
      throw new Error(
        `Decisión no disponible: ${JSON.stringify(d)} (${opcion?.motivo ?? 'no existe'})`,
      );
    }
    const p = structuredClone(previa);
    p.decisiones.push({ ...d });
    const porque = [ultimoVisible(p)];
    const antes = p.registro.length;

    switch (d.tipo) {
      case 'asignar': {
        const suceso = anotar(p, 'tarea_empieza', porque, { sobre: d.accion, quien: d.persona });
        persona(p, d.persona).tarea = {
          accion: d.accion,
          desde: p.minuto,
          hasta: p.minuto + opcion.minutos,
          suceso,
          ayudada: false,
        };
        break;
      }
      case 'cancelar': {
        const estado = persona(p, d.persona);
        if (estado.tarea) {
          anotar(p, 'tarea_cancelada', [estado.tarea.suceso], {
            sobre: estado.tarea.accion,
            quien: d.persona,
          });
        }
        delete estado.tarea;
        if (p.ayudando === d.persona) delete p.ayudando;
        break;
      }
      case 'ayudar': {
        const { tarea } = persona(p, d.persona);
        if (tarea) {
          tarea.hasta = p.minuto + Math.ceil((tarea.hasta - p.minuto) * (1 - ajustes.ayuda));
          tarea.ayudada = true;
          p.ayudando = d.persona;
          anotar(p, 'ayuda', [tarea.suceso], { quien: d.persona });
        }
        break;
      }
      case 'fijar_causa': {
        p.causaFijada = d.causa;
        const pruebas = p.pizarra.filter((e) => e.estado === 'hallada').map((e) => e.suceso);
        anotar(p, 'causa_fijada', pruebas.length ? pruebas : porque, { sobre: d.causa });
        break;
      }
      case 'hablar': {
        const conv = obtener(conversaciones, d.conversacion);
        const respuesta = conv.respuestas[d.respuesta];
        if (!respuesta) break;
        const pendiente = p.pendientes.find((x) => x.conversacion === conv.id);
        p.pendientes = p.pendientes.filter((x) => x !== pendiente);
        if (!p.abiertas.includes(conv.id)) p.abiertas.push(conv.id);
        const suceso = anotar(p, 'conversacion', pendiente ? [pendiente.suceso] : porque, {
          sobre: conv.id,
          quien: conv.con,
          respuesta: d.respuesta,
        });
        // Mientras hablas, el resto del mundo sigue.
        for (let i = 0; i < respuesta.minutos && !p.fin; i++) vivirMinuto(p);
        if (p.fin) break;
        aplicarEfectos(p, respuesta.efectos, conv, suceso);
        if (respuesta.sigue) abrir(p, obtener(conversaciones, respuesta.sigue), suceso);
        break;
      }
      case 'adelante':
        avanzar(p);
        break;
      case 'cerrar':
        terminar(p, 'cierre', porque);
        break;
    }
    const primero = p.registro[antes];
    if (primero) primero.decision = p.decisiones.length - 1;
    return p;
  }

  const animoDe = (confianza: number): Animo =>
    confianza < 34 ? 'mal' : confianza < 67 ? 'regular' : 'bien';

  function ver(p: Partida): Vista {
    const {
      oculto: _o,
      agenda: _a,
      decisiones: _d,
      confianza,
      marcas: _m,
      abiertas: _ab,
      ...resto
    } = p;
    const { registro } = p;
    // Los sucesos ocultos dejarían saltos en la numeración, y un salto ya es una pista.
    const visible = (id: number) => indiceVisible(registro, id);
    return structuredClone({
      ...resto,
      servicio: servicio(p),
      animo: Object.fromEntries(PUBLICOS.map((x) => [x, animoDe(confianza[x])])) as Record<
        Publico,
        Animo
      >,
      registro: renumerar(registro),
      pizarra: p.pizarra.map((e) => ({ ...e, suceso: visible(e.suceso) })),
      promesas: p.promesas.map((e) => ({ ...e, suceso: visible(e.suceso) })),
      pendientes: p.pendientes.map((e) => ({ ...e, suceso: visible(e.suceso) })),
      equipo: Object.fromEntries(
        Object.entries(p.equipo).map(([id, e]) => [
          id,
          e.tarea ? { ...e, tarea: { ...e.tarea, suceso: visible(e.tarea.suceso) } } : e,
        ]),
      ),
      certeza: certeza(p.pizarra),
    });
  }

  /** Qué causa encaja mejor con la pizarra. Solo usa lo que el jugador ya sabe. */
  function certeza(pizarra: readonly EntradaPizarra[]): Record<CausaId, number> {
    const peso = CAUSAS.map((causa) =>
      pizarra.reduce((total, { pista, estado }) => {
        if (estado === 'perdida' || estado === 'rumor') return total;
        const p = obtener(pistas, pista).segun[causa];
        return total * (estado === 'hallada' ? p : 1 - p);
      }, 1),
    );
    const suma = peso.reduce((a, b) => a + b, 0);
    return Object.fromEntries(CAUSAS.map((causa, i) => [causa, (peso[i] ?? 0) / suma])) as Record<
      CausaId,
      number
    >;
  }

  return {
    crearPartida,
    opciones,
    aplicar,
    ver,
    repetir: (codigo, modo, decisiones) =>
      decisiones.reduce((p, d) => aplicar(p, d), crearPartida(codigo, modo)),
  };
}

const indiceVisible = (registro: readonly Suceso[], id: number): number =>
  registro.slice(0, id).filter((s) => s.visible).length;

function renumerar(registro: readonly Suceso[]): Suceso[] {
  return registro
    .filter((s) => s.visible)
    .map((s, id) => ({
      ...s,
      id,
      porque: s.porque.filter((x) => registro[x]?.visible).map((x) => indiceVisible(registro, x)),
    }));
}
