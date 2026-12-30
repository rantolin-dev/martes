import type { z } from 'zod';
import type { Condicion, Contenido, Conversacion, Efecto } from '../motor/tipos.ts';
import { ESQUEMAS, type NombreArchivo } from './esquemas.ts';

export type Crudo = Record<NombreArchivo, unknown>;
export type Resultado = { ok: true; contenido: Contenido } | { ok: false; errores: string[] };

/** Comprueba la forma de cada archivo y después que todo lo que se menciona exista. */
export function validar(crudo: Crudo): Resultado {
  const errores: string[] = [];
  const leido: Partial<Record<NombreArchivo, unknown>> = {};
  for (const nombre of Object.keys(ESQUEMAS) as NombreArchivo[]) {
    const r = (ESQUEMAS[nombre] as z.ZodType).safeParse(crudo[nombre]);
    if (r.success) leido[nombre] = r.data;
    else
      errores.push(
        ...r.error.issues.map((i) => `${nombre} › ${ruta(crudo[nombre], i.path)}: ${i.message}`),
      );
  }
  if (errores.length) return { ok: false, errores };

  const { ajustes, ...resto } = leido as {
    ajustes: Contenido['ajustes'] & { version: number };
  } & Omit<Contenido, 'ajustes' | 'version'>;
  const { version, ...numeros } = ajustes;
  const contenido: Contenido = { version, ...resto, ajustes: numeros };
  errores.push(...revisarReferencias(contenido));
  return errores.length ? { ok: false, errores } : { ok: true, contenido };
}

/** Cambia los índices por el identificador, que es lo que se busca en el archivo. */
function ruta(dato: unknown, camino: readonly PropertyKey[]): string {
  let actual = dato as Record<PropertyKey, unknown> | undefined;
  const partes = camino.map((paso) => {
    actual = actual?.[paso] as typeof actual;
    const propio = typeof paso === 'number' ? actual?.['id'] : undefined;
    return typeof propio === 'string' ? propio : String(paso);
  });
  return partes.join(' › ') || '(archivo)';
}

function revisarReferencias(c: Contenido): string[] {
  const errores: string[] = [];
  const ids = (lista: readonly { id: string }[], archivo: string): Set<string> => {
    const vistos = new Set<string>();
    for (const { id } of lista) {
      if (vistos.has(id)) errores.push(`${archivo} › ${id}: identificador repetido`);
      vistos.add(id);
    }
    return vistos;
  };
  const pistas = ids(c.pistas, 'pistas');
  const acciones = ids(c.acciones, 'acciones');
  const personas = ids(c.personas, 'personas');
  const conversaciones = ids(c.conversaciones, 'conversaciones');
  ids(c.causas, 'causas');
  const existe = (conjunto: Set<string>, id: string, donde: string, que: string) => {
    if (!conjunto.has(id)) errores.push(`${donde}: no existe ${que} «${id}»`);
  };
  const conTareas = new Set(c.personas.filter((p) => p.tareas).map((p) => p.id));

  for (const causa of c.causas) {
    const donde = `causas › ${causa.id}`;
    existe(acciones, causa.repara, donde, 'la acción');
    if (
      acciones.has(causa.repara) &&
      c.acciones.find((a) => a.id === causa.repara)?.efecto.tipo !== 'reparar'
    ) {
      errores.push(`${donde}: «${causa.repara}» no es una reparación`);
    }
    for (const id of causa.detienen) existe(acciones, id, donde, 'la acción');
    if (causa.empeora > 0 && !causa.detienen.length) {
      errores.push(`${donde}: empeora y no hay nada que la detenga`);
    }
  }

  const buscadas = new Set<string>();
  for (const accion of c.acciones) {
    const donde = `acciones › ${accion.id}`;
    for (const quien of accion.puede) {
      existe(personas, quien, donde, 'la persona');
      if (personas.has(quien) && !conTareas.has(quien))
        errores.push(`${donde}: «${quien}» no acepta tareas`);
    }
    if (accion.efecto.tipo === 'buscar') {
      for (const id of accion.efecto.pistas) {
        existe(pistas, id, donde, 'la pista');
        buscadas.add(id);
      }
    }
  }
  for (const id of pistas)
    if (!buscadas.has(id)) errores.push(`pistas › ${id}: no se puede encontrar`);

  const enlazadas = new Set<string>();
  const marcadas = new Set<string>();
  const consultadas: [string, string][] = [];

  const revisarCondicion = (x: Condicion, donde: string, puedeOculto: boolean): void => {
    if ('no' in x) revisarCondicion(x.no, donde, puedeOculto);
    else if ('hablado' in x) existe(conversaciones, x.hablado, donde, 'la conversación');
    else if ('hallada' in x) existe(pistas, x.hallada, donde, 'la pista');
    else if ('marca' in x) consultadas.push([x.marca, donde]);
    else if (('oculto' in x || 'causa' in x) && !puedeOculto) {
      errores.push(
        `${donde}: delata algo oculto; solo puede decidir qué se programa para más tarde`,
      );
    }
  };
  const revisarEfecto = (x: Efecto, donde: string): void => {
    if ('pista' in x) existe(pistas, x.pista.id, donde, 'la pista');
    else if ('cansancio' in x) existe(conTareas, x.cansancio.quien, donde, 'en el equipo');
    else if ('marca' in x) marcadas.add(x.marca);
    else if ('programar' in x) {
      existe(conversaciones, x.programar.conversacion, donde, 'la conversación');
      enlazadas.add(x.programar.conversacion);
    } else if ('si' in x) {
      const ramas = [...x.entonces, ...(x.si_no ?? [])];
      // Un efecto inmediato distinto según lo oculto se lo contaría al jugador.
      revisarCondicion(
        x.si,
        donde,
        ramas.every((r) => 'programar' in r),
      );
      for (const r of ramas) revisarEfecto(r, donde);
    }
  };

  for (const conv of c.conversaciones) {
    const donde = `conversaciones › ${conv.id}`;
    existe(personas, conv.con, donde, 'la persona');
    if (conv.repetible && conv.inicia === 'ellos') {
      errores.push(`${donde}: solo puede repetirse lo que inicia el jugador`);
    }
    for (const x of conv.cuando.si) revisarCondicion(x, donde, false);
    for (const x of conv.espera?.efectos ?? []) revisarEfecto(x, donde);
    conv.respuestas.forEach((r, i) => {
      const aqui = `${donde} › respuesta ${i + 1}`;
      if (r.sigue) {
        existe(conversaciones, r.sigue, aqui, 'la conversación');
        enlazadas.add(r.sigue);
      }
      // Si no cambia nada, sobra.
      if (!r.efectos.length && !r.sigue) errores.push(`${aqui}: no cambia nada`);
      for (const x of r.efectos) revisarEfecto(x, aqui);
    });
  }
  for (const conv of c.conversaciones as Conversacion[]) {
    if (conv.solo_enlazada && !enlazadas.has(conv.id)) {
      errores.push(`conversaciones › ${conv.id}: nadie la abre`);
    }
  }
  for (const [marca, donde] of consultadas) {
    if (!marcadas.has(marca)) errores.push(`${donde}: nadie pone la marca «${marca}»`);
  }
  const usadas = new Set(consultadas.map(([marca]) => marca));
  for (const marca of marcadas) {
    if (!usadas.has(marca))
      errores.push(`conversaciones: la marca «${marca}» no tiene consecuencias`);
  }
  return errores;
}
