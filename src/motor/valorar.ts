import type { Contenido, Partida, TipoSuceso } from './tipos.ts';

export const NOTAS = ['contencion', 'continuidad', 'comunicacion', 'pruebas', 'personas'] as const;
export type NotaId = (typeof NOTAS)[number];
/** 0 mal, 1 justo, 2 bien, 3 muy bien. */
export type Nivel = 0 | 1 | 2 | 3;
export type Hecho =
  | { tipo: 'contenido'; minuto: number }
  | { tipo: 'nunca_contenido' }
  | { tipo: 'nada_que_contener' }
  | { tipo: 'aislado_de_mas'; minutos: number }
  | { tipo: 'reabierto' }
  | { tipo: 'alcance'; puntos: number }
  | { tipo: 'recuperado'; minuto: number }
  | { tipo: 'sin_recuperar' }
  | { tipo: 'en_papel'; minuto: number }
  | { tipo: 'promesas'; cumplidas: number; rotas: number }
  | { tipo: 'silencios'; veces: number }
  | { tipo: 'sin_respuesta'; veces: number }
  | { tipo: 'informes'; veces: number }
  | { tipo: 'pruebas_copiadas'; minuto: number }
  | { tipo: 'pruebas_borradas'; minuto: number }
  | { tipo: 'pruebas_intactas' }
  | { tipo: 'plantilla'; confianza: number }
  | { tipo: 'agotada'; quien: string };
export type Nota = { id: NotaId; nivel: Nivel; hechos: Hecho[] };

const acotar = (n: number): Nivel => Math.max(0, Math.min(3, n)) as Nivel;

/** Las cinco notas de una partida terminada. No hay media: cada una se explica con hechos. */
export function valorar(p: Partida, contenido: Contenido): Nota[] {
  const { fin, registro } = p;
  if (!fin) throw new Error('La partida no ha terminado');
  const { ajustes } = contenido;
  const primero = (tipo: TipoSuceso) => registro.find((s) => s.tipo === tipo);
  const ultimo = (tipo: TipoSuceso) => registro.findLast((s) => s.tipo === tipo);
  const cuantos = (tipo: TipoSuceso) => registro.filter((s) => s.tipo === tipo).length;
  const notas: Nota[] = [];

  // Contención: cuánto tardó en pararse de verdad.
  const nadaQueContener = !contenido.causas.find((c) => c.id === fin.causa)?.detienen.length;
  if (nadaQueContener) {
    const aislada = primero('red_aislada');
    const abierta = registro.find(
      (s) => s.id > (aislada?.id ?? Infinity) && ['red_reconectada', 'recuperado'].includes(s.tipo),
    );
    const minutos = aislada ? (abierta?.minuto ?? ajustes.fin) - aislada.minuto : 0;
    notas.push({
      id: 'contencion',
      nivel: minutos === 0 ? 3 : minutos <= 90 ? 2 : minutos <= 240 ? 1 : 0,
      hechos: [
        { tipo: 'nada_que_contener' },
        ...(minutos ? [{ tipo: 'aislado_de_mas', minutos } as const] : []),
      ],
    });
  } else {
    const parado = p.oculto.contenido ? ultimo('contenido') : undefined;
    const tardanza = parado ? parado.minuto - ajustes.inicio : Infinity;
    const nivel = tardanza <= 60 ? 3 : tardanza <= 150 ? 2 : tardanza <= 300 ? 1 : 0;
    const puntos = Math.round(p.oculto.alcance);
    notas.push({
      id: 'contencion',
      nivel: puntos >= 50 ? acotar(Math.min(1, nivel)) : nivel,
      hechos: [
        parado ? { tipo: 'contenido', minuto: parado.minuto } : { tipo: 'nunca_contenido' },
        cuantos('reabierto') ? { tipo: 'reabierto' } : { tipo: 'alcance', puntos },
      ],
    });
  }

  // Continuidad: horas de trabajo perdidas.
  const horas = fin.coste.servicio / ajustes.eurosHora;
  const arreglado = primero('recuperado');
  const papel = primero('en_papel');
  notas.push({
    id: 'continuidad',
    nivel: horas <= 1.3 ? 3 : horas <= 2.4 ? 2 : horas <= 3.6 ? 1 : 0,
    hechos: [
      arreglado ? { tipo: 'recuperado', minuto: arreglado.minuto } : { tipo: 'sin_recuperar' },
      ...(papel ? [{ tipo: 'en_papel', minuto: papel.minuto } as const] : []),
    ],
  });

  // Comunicación: lo prometido, lo callado y lo que se quedó sin contestar.
  const { cumplidas, rotas } = fin.promesas;
  const silencios = cuantos('silencio');
  const plantones = cuantos('sin_respuesta');
  const informes = cuantos('informado');
  notas.push({
    id: 'comunicacion',
    nivel: acotar(
      3 - rotas - Math.ceil(silencios / 3) - Math.floor(plantones / 2) - (informes ? 0 : 1),
    ),
    hechos: [
      cumplidas + rotas
        ? { tipo: 'promesas', cumplidas, rotas }
        : { tipo: 'informes', veces: informes },
      ...(silencios > 0
        ? [{ tipo: 'silencios', veces: silencios } as const]
        : plantones > 0
          ? [{ tipo: 'sin_respuesta', veces: plantones } as const]
          : []),
    ],
  });

  // Pruebas: si mañana se podría explicar qué pasó.
  const copiadas = primero('pruebas_copiadas');
  const borradas = primero('pruebas_borradas');
  notas.push({
    id: 'pruebas',
    nivel: borradas ? (cuantos('pista_perdida') ? 0 : 1) : copiadas ? 3 : 2,
    hechos: [
      borradas
        ? { tipo: 'pruebas_borradas', minuto: borradas.minuto }
        : copiadas
          ? { tipo: 'pruebas_copiadas', minuto: copiadas.minuto }
          : { tipo: 'pruebas_intactas' },
    ],
  });

  // Personas: cómo acaba el equipo.
  const confianza = Math.round(fin.confianza.plantilla);
  const agotada = Object.entries(p.equipo).find(
    ([, e]) => e.cansancio > ajustes.cansancio.limite,
  )?.[0];
  notas.push({
    id: 'personas',
    nivel: acotar(
      (confianza >= 70 ? 3 : confianza >= 50 ? 2 : confianza >= 30 ? 1 : 0) - (agotada ? 1 : 0),
    ),
    hechos: [
      { tipo: 'plantilla', confianza },
      ...(agotada ? [{ tipo: 'agotada', quien: agotada } as const] : []),
    ],
  });
  return notas;
}
