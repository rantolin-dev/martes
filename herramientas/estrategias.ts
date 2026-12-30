/**
 * Formas de jugar para medir el equilibrio. Solo usan lo que vería una persona: `ver` y `opciones`.
 */
import { crearAzar } from '../src/motor/azar.ts';
import {
  codigoDe,
  crearMotor,
  type AccionId,
  type CausaId,
  type Partida,
} from '../src/motor/index.ts';
import { contenido } from '../src/contenido/index.ts';

/**
 * El prototipo no tenía conversaciones ni confianza, así que se comparan sin ellas. Medir el
 * equilibrio con todo dentro es la tarea 9.
 */
export const motor = crearMotor({
  ...contenido,
  conversaciones: [],
  ajustes: {
    ...contenido.ajustes,
    confianza: { ...contenido.ajustes.confianza, silencio: { tras: 90, cada: 30, resta: 0 } },
  },
});
export const ESTRATEGIAS = [
  'aislar_primero',
  'investigar_primero',
  'prisas',
  'azar',
  'aislar_y_esperar',
] as const;
export type Estrategia = (typeof ESTRATEGIAS)[number];

const BUSQUEDAS = [
  'mirar_accesos',
  'mirar_cambios',
  'mirar_equipo',
  'mirar_correo',
  'mirar_carpetas',
  'llamar_proveedor',
  'preguntar_clientes',
];
/** Lo que haría alguien que cree saber la causa. No sale del motor: es criterio del jugador. */
const RESPUESTA: Record<CausaId, { frena?: AccionId; arregla: AccionId }> = {
  secuestro: { frena: 'aislar_red', arregla: 'restaurar_copias' },
  correo: { frena: 'cerrar_sesiones', arregla: 'reconectar_pedidos' },
  proveedor: { arregla: 'volver_version' },
  despiste: { frena: 'cerrar_enlace', arregla: 'corregir_permisos' },
  cuenta_olvidada: { frena: 'bloquear_cuentas', arregla: 'restaurar_copias' },
};
const SEGURO = 0.85;

class Jugador {
  p: Partida;
  constructor(codigo: string) {
    this.p = motor.crearPartida(codigo, 'con_cafe');
  }
  /** Reparte acciones entre quien esté libre y espera a que terminen todas. */
  hacer(...acciones: AccionId[]): void {
    for (const accion of acciones) {
      if (this.p.fin) return;
      const libres = motor
        .opciones(this.p)
        .filter(
          (o) => o.disponible && o.decision.tipo === 'asignar' && o.decision.accion === accion,
        );
      // Iker es el único que puede con lo difícil: se le deja libre si otra persona puede hacerlo.
      const opcion =
        libres.find((o) => 'persona' in o.decision && o.decision.persona !== 'iker') ?? libres[0];
      if (opcion) this.p = motor.aplicar(this.p, opcion.decision);
    }
    while (!this.p.fin && Object.values(this.p.equipo).some((e) => e.tarea)) {
      this.p = motor.aplicar(this.p, { tipo: 'adelante' });
    }
  }
  get sospecha(): [CausaId, number] {
    const [primera] = Object.entries(motor.ver(this.p).certeza).sort((a, b) => b[1] - a[1]);
    return primera as [CausaId, number];
  }
  /** Investiga de dos en dos hasta estar seguro. */
  investigar(pendientes: AccionId[]): void {
    while (!this.p.fin && pendientes.length && this.sospecha[1] < SEGURO) {
      this.hacer(...pendientes.splice(0, 2));
    }
  }
  /** Aplica la respuesta a la causa más probable. */
  responder(): boolean {
    if (this.p.fin) return false;
    const [causa] = this.sospecha;
    const { frena, arregla } = RESPUESTA[causa];
    if (this.p.causaFijada !== causa) {
      this.p = motor.aplicar(this.p, { tipo: 'fijar_causa', causa });
    }
    if (frena) this.hacer(frena);
    this.hacer(arregla);
    return this.p.recuperado;
  }
}

export function jugar(codigo: string, estrategia: Estrategia): Partida {
  const j = new Jugador(codigo);
  const pendientes = [...BUSQUEDAS];

  switch (estrategia) {
    case 'aislar_primero':
      j.hacer('aislar_red');
      j.investigar(pendientes);
      if (j.sospecha[0] !== 'secuestro') j.hacer('reconectar_red');
      if (!j.responder()) {
        while (pendientes.length && !j.p.fin) j.hacer(...pendientes.splice(0, 2));
        j.responder();
      }
      break;
    case 'investigar_primero':
      j.investigar(pendientes);
      if (!j.responder()) {
        while (pendientes.length && !j.p.fin) j.hacer(...pendientes.splice(0, 2));
        j.responder();
      }
      break;
    case 'prisas': {
      j.hacer('reiniciar');
      const orden = [
        'llamar_proveedor',
        'mirar_equipo',
        'mirar_cambios',
        'mirar_accesos',
        'mirar_correo',
        'mirar_carpetas',
      ];
      for (const busqueda of orden) {
        j.hacer(busqueda);
        if (j.p.fin || j.responder()) break;
      }
      break;
    }
    case 'azar': {
      const azar = crearAzar(codigo, 'jugador');
      const utiles = contenido.acciones.map((a) => a.id);
      for (let i = 0; i < 14 && !j.p.fin && !j.p.recuperado; i++) j.hacer(azar.elegir(utiles));
      break;
    }
    case 'aislar_y_esperar':
      j.hacer('aislar_red');
      break;
  }
  while (!j.p.fin) j.p = motor.aplicar(j.p, { tipo: j.p.recuperado ? 'cerrar' : 'adelante' });
  return j.p;
}

export type Resumen = {
  partidas: number;
  coste: number;
  recuperadas: number;
  aciertos: number;
  cierre: number;
};

/** Media por causa y estrategia sobre los primeros `cuantos` códigos. */
export function simular(estrategia: Estrategia, cuantos: number): Map<CausaId, Resumen> {
  const total = new Map<CausaId, Resumen>();
  for (let i = 0; i < cuantos; i++) {
    const { fin, registro } = jugar(codigoNumero(i), estrategia);
    if (!fin) throw new Error('La partida no terminó');
    const r = total.get(fin.causa) ?? {
      partidas: 0,
      coste: 0,
      recuperadas: 0,
      aciertos: 0,
      cierre: 0,
    };
    r.partidas++;
    r.coste += fin.coste.total;
    r.recuperadas += Number(fin.recuperado);
    r.aciertos += Number(fin.acertada);
    r.cierre += registro.at(-1)?.minuto ?? 0;
    total.set(fin.causa, r);
  }
  for (const r of total.values()) {
    for (const k of ['coste', 'recuperadas', 'aciertos', 'cierre'] as const) r[k] /= r.partidas;
  }
  return total;
}

/** Reparte los códigos por todo el espacio, en lugar de usar los primeros. */
export const codigoNumero = (i: number): string => codigoDe(i * 7919 + 13, contenido.version);
