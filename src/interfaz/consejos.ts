import type {
  AccionId,
  CausaId,
  Contenido,
  Decision,
  Opcion,
  PersonaId,
  Vista,
} from '../motor/index.ts';
import { CAUSA } from './textos.ts';

/** Una pista para quien no sabe por dónde seguir: qué hacer, por qué y dónde. */
export type Consejo = {
  que: string;
  porque: string;
  donde: 'hablar' | 'equipo' | 'adelante' | 'pizarra' | 'cerrar';
  /** La decisión exacta, para resaltar su botón. Al hablar no hay: la respuesta la elige quien juega. */
  decision?: Decision;
};

/** Con esto ya merece la pena actuar: esperar más también cuesta. */
const SEGURO = 0.8;
const SIN_NOTICIAS = 75;
/** Primero lo que más distingue unas causas de otras. */
const BUSQUEDAS: AccionId[] = [
  'mirar_accesos',
  'mirar_cambios',
  'mirar_equipo',
  'mirar_correo',
  'mirar_carpetas',
  'llamar_proveedor',
  'preguntar_clientes',
];

/**
 * Solo mira lo que el jugador ya tiene delante (`ver` y `opciones`), así que no puede chivarse de
 * nada. Puede equivocarse, igual que él.
 */
export function aconsejar(vista: Vista, opciones: Opcion[], contenido: Contenido): Consejo {
  const nombre = (id: PersonaId) => contenido.personas.find((p) => p.id === id)?.nombre ?? id;
  const accion = (id: AccionId) => contenido.acciones.find((a) => a.id === id);
  const enMarcha = (id: AccionId) =>
    Object.values(vista.equipo).some((e) => e.tarea?.accion === id);
  const ocupados = Object.entries(vista.equipo).filter(([, e]) => e.tarea);
  const adelante = (porque: string): Consejo => ({
    que: 'Pulsa «Adelante».',
    porque,
    donde: 'adelante',
    decision: { tipo: 'adelante' },
  });
  /** Quién puede hacerlo ahora. A Iker se le reserva para lo que solo sabe hacer él. */
  const encargar = (id: AccionId, porque?: string): Consejo | undefined => {
    const libres = opciones.flatMap((o) =>
      o.disponible && o.decision.tipo === 'asignar' && o.decision.accion === id ? [o.decision] : [],
    );
    const decision = libres.find((d) => d.persona !== 'iker') ?? libres[0];
    const a = accion(id);
    if (!decision || !a) return undefined;
    return {
      que: `Encarga a ${nombre(decision.persona)}: «${a.nombre}».`,
      porque: porque ?? a.para,
      donde: 'equipo',
      decision,
    };
  };

  if (vista.ayudando)
    return adelante(
      `Estás ayudando a ${nombre(vista.ayudando)}. El reloj saltará a lo siguiente que ocurra.`,
    );

  const espera = vista.pendientes[0];
  const conv = contenido.conversaciones.find((c) => c.id === espera?.conversacion);
  const habladas = vista.registro.filter((s) => s.tipo === 'conversacion').length;
  if (conv) {
    return {
      que: `Contesta a ${nombre(conv.con)}.`,
      porque:
        habladas < 2
          ? 'Hablar gasta minutos, pero quien no recibe respuesta decide por su cuenta.'
          : (contenido.personas.find((p) => p.id === conv.con)?.rol ?? ''),
      donde: 'hablar',
    };
  }
  if (vista.recuperado) {
    return {
      que: 'Da el incidente por cerrado.',
      porque: 'Los pedidos funcionan y nadie espera nada de ti.',
      donde: 'cerrar',
      decision: { tipo: 'cerrar' },
    };
  }

  // Ha empezado una reparación: lo único útil es dejar trabajar.
  const reparando = ocupados.find(
    ([, e]) => accion(e.tarea?.accion ?? '')?.efecto.tipo === 'reparar',
  );
  const callado = vista.minuto - (vista.informado.direccion ?? contenido.ajustes.inicio);
  const noticias = opciones.find(
    (o) =>
      o.disponible &&
      o.decision.tipo === 'hablar' &&
      o.decision.conversacion === 'direccion.noticias',
  );
  if (callado >= SIN_NOTICIAS && noticias) {
    return {
      que: 'Da noticias a dirección.',
      porque: 'Lleva más de una hora sin saber nada. Si se cansa, pondrá a otra persona al mando.',
      donde: 'hablar',
    };
  }
  if (reparando) {
    return adelante(
      `${nombre(reparando[0])} está con el arreglo. Solo queda dejar que pase el tiempo.`,
    );
  }

  // Lo que ya se intentó arreglar y no funcionó deja de ser la primera sospecha.
  const falladas = new Set(
    contenido.causas.filter((c) => vista.hechas.includes(c.repara)).map((c) => c.repara),
  );
  const orden = (Object.entries(vista.certeza) as [CausaId, number][]).sort((a, b) => b[1] - a[1]);
  const quedan = BUSQUEDAS.filter((id) => !vista.hechas.includes(id));
  const [sospecha, certeza] =
    orden.find(([id]) => {
      const repara = contenido.causas.find((c) => c.id === id)?.repara ?? '';
      return !falladas.has(repara) || !quedan.length;
    }) ??
    orden[0] ??
    (['secuestro', 0] as [CausaId, number]);

  if (certeza >= SEGURO || !quedan.length) {
    const causa = contenido.causas.find((c) => c.id === sospecha);
    if (vista.causaFijada !== sospecha) {
      return {
        que: `Marca «${CAUSA[sospecha]}» en la pizarra.`,
        porque: `Es lo que mejor encaja con las pistas. ${causa?.que_es ?? ''}`,
        donde: 'pizarra',
        decision: { tipo: 'fijar_causa', causa: sospecha },
      };
    }
    const freno = causa?.detienen[0];
    if (freno && !vista.hechas.includes(freno)) {
      if (enMarcha(freno))
        return adelante('Hay que esperar a que termine de pararlo antes de arreglar nada.');
      const c = encargar(freno, `Primero se para y luego se arregla. ${accion(freno)?.para ?? ''}`);
      return c ?? adelante('Quien puede pararlo está ocupado. Espera a que termine.');
    }
    if (causa) {
      const c = encargar(
        causa.repara,
        `No queda nada que parar. ${accion(causa.repara)?.para ?? ''}`,
      );
      // Con la red cortada sin motivo nadie trabaja, aunque se arregle lo demás.
      const sobra = vista.aislada && !causa.detienen.includes('aislar_red');
      const conectar = sobra ? encargar('reconectar_red') : undefined;
      return (
        conectar ?? c ?? adelante('Quien puede arreglarlo está ocupado. Espera a que termine.')
      );
    }
  }

  for (const id of quedan) {
    if (enMarcha(id)) continue;
    const c = encargar(
      id,
      ocupados.length
        ? `${accion(id)?.para ?? ''} Lola e Iker pueden trabajar a la vez.`
        : accion(id)?.para,
    );
    if (c) return c;
  }
  return adelante('Todo el mundo está trabajando. El reloj saltará a lo siguiente que ocurra.');
}
