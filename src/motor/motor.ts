import { crearAzar } from './azar.ts';
import { leerCodigo } from './codigo.ts';
import {
  CAUSAS,
  type Accion,
  type Causa,
  type CausaId,
  type Contenido,
  type Decision,
  type EntradaPizarra,
  type Final,
  type Modo,
  type Motivo,
  type Opcion,
  type Partida,
  type PersonaId,
  type Suceso,
  type Tarea,
  type TipoSuceso,
  type Vista,
} from './tipos.ts';

type DatosSuceso = Partial<Pick<Suceso, 'visible' | 'sobre' | 'quien'>>;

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
  ('causa' in a ? a.causa : '') === ('causa' in b ? b.causa : '');

export function crearMotor(contenido: Contenido): Motor {
  const { ajustes } = contenido;
  const acciones = new Map(contenido.acciones.map((a) => [a.id, a]));
  const pistas = new Map(contenido.pistas.map((x) => [x.id, x]));
  const causas = new Map(contenido.causas.map((c) => [c.id, c]));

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
        if (p.pruebas === 'intactas') p.pruebas = 'copiadas';
        anotar(p, 'pruebas_copiadas', [fin], { quien });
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
        if (p.pruebas === 'intactas') {
          p.pruebas = 'borradas';
          anotar(p, 'pruebas_borradas', [fin], { visible: false, quien });
        }
        anotar(p, 'sin_efecto', [fin], { sobre: accion.id, quien });
        break;
      case 'probar_copia':
        p.copia = p.oculto.copiaMala ? 'mala' : 'buena';
        anotar(p, 'copia_probada', [fin], { sobre: p.copia, quien });
        break;
      case 'papel':
        p.enPapel = true;
        anotar(p, 'en_papel', [fin], { quien });
        break;
      case 'reparar':
        reparar(p, accion, quien, fin);
        break;
    }
  }

  // --- Tiempo ----------------------------------------------------------------------------------

  function cumplirAgenda(p: Partida): boolean {
    const toca = p.agenda.filter((a) => a.minuto <= p.minuto);
    if (!toca.length) return false;
    p.agenda = p.agenda.filter((a) => a.minuto > p.minuto);
    for (const _ of toca) {
      const bastante = servicio(p) >= ajustes.camion.servicioMinimo;
      const porque = bastante
        ? [ultimo(p, 'recuperado', 'en_papel')]
        : [ultimo(p, 'aviso_inicial', 'red_aislada', 'recaida')];
      anotar(p, bastante ? 'camion_cargado' : 'camion_vacio', porque);
    }
    return true;
  }

  /** Avanza hasta lo primero que ocurra y que el jugador deba saber. */
  function avanzar(p: Partida): void {
    while (p.minuto < ajustes.fin) {
      pasaUnMinuto(p);
      let algo = cumplirAgenda(p);
      for (const [quien, estado] of Object.entries(p.equipo)) {
        if (estado.tarea && estado.tarea.hasta <= p.minuto) {
          terminarTarea(p, quien, estado.tarea);
          algo = true;
        }
      }
      if (algo) return;
    }
    terminar(p, 'fin_jornada', [ultimoVisible(p)]);
  }

  function terminar(p: Partida, motivo: Final['motivo'], porque: number[]): void {
    anotar(p, motivo, porque);
    // Cerrar antes de tiempo no detiene el daño: el resto del día también cuenta.
    while (p.minuto < ajustes.fin) pasaUnMinuto(p);
    const { servicio: porServicio, alcance } = p.oculto.coste;
    p.fin = {
      motivo,
      recuperado: p.recuperado,
      causa: p.oculto.causa,
      acertada: p.causaFijada === p.oculto.causa,
      coste: {
        servicio: Math.round(porServicio),
        alcance: Math.round(alcance),
        total: Math.round(porServicio + alcance),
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
    // Buscar dos veces en el mismo sitio no aporta nada; reparar otra vez, sí puede.
    const repetible = accion.efecto.tipo === 'reparar' || accion.efecto.tipo === 'reiniciar';
    return !repetible && p.hechas.includes(accion.id) ? 'ya_hecho' : undefined;
  }

  function opciones(p: Partida): Opcion[] {
    if (p.fin) return [];
    const lista: Opcion[] = [];
    const poner = (decision: Decision, minutos: number, motivo?: Motivo) =>
      lista.push({ decision, minutos, disponible: !motivo, ...(motivo && { motivo }) });

    for (const { id } of contenido.personas) {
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
        coste: { servicio: 0, alcance: 0 },
      },
      recuperado: false,
      aislada: false,
      enPapel: false,
      pruebas: 'intactas',
      copia: 'sin_probar',
      hechas: [],
      equipo: Object.fromEntries(
        contenido.personas.map(({ id }) => [id, { cansancio: ajustes.cansancio.inicial }]),
      ),
      pizarra: [],
      agenda: [{ minuto: ajustes.camion.minuto, suceso: 'camion' }],
      decisiones: [],
      registro: [],
    };
    anotar(p, 'aviso_inicial', []);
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
      case 'adelante':
        avanzar(p);
        break;
      case 'cerrar':
        terminar(p, 'cierre', porque);
        break;
    }
    return p;
  }

  function ver(p: Partida): Vista {
    const { oculto: _oculto, agenda: _agenda, decisiones: _decisiones, registro, ...resto } = p;
    return structuredClone({
      ...resto,
      servicio: servicio(p),
      // Los identificadores saltan cuando hay un suceso oculto: eso lo delataría, así que se renumeran.
      registro: renumerar(registro),
      pizarra: p.pizarra.map((e) => ({ ...e, suceso: indiceVisible(registro, e.suceso) })),
      equipo: Object.fromEntries(
        Object.entries(p.equipo).map(([id, e]) => [
          id,
          e.tarea
            ? { ...e, tarea: { ...e.tarea, suceso: indiceVisible(registro, e.tarea.suceso) } }
            : e,
        ]),
      ),
      certeza: certeza(p.pizarra),
    });
  }

  /** Qué causa encaja mejor con la pizarra. Solo usa lo que el jugador ya sabe. */
  function certeza(pizarra: readonly EntradaPizarra[]): Record<CausaId, number> {
    const peso = CAUSAS.map((causa) =>
      pizarra.reduce((total, { pista, estado }) => {
        if (estado === 'perdida') return total;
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
