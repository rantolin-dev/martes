/**
 * Formas de jugar para medir el equilibrio. Solo usan lo que vería una persona: `ver` y `opciones`.
 */
import { crearAzar } from '../motor/azar.ts';
import {
  codigoDe,
  crearMotor,
  type AccionId,
  type CausaId,
  type Decision,
  type Motor,
  type Partida,
} from '../motor/index.ts';
import { contenido } from '../contenido/index.ts';

/**
 * El prototipo no tenía conversaciones ni confianza, así que se comparan sin ellas.
 */
const motorTecnico = crearMotor({
  ...contenido,
  conversaciones: [],
  ajustes: {
    ...contenido.ajustes,
    confianza: { ...contenido.ajustes.confianza, silencio: { tras: 90, cada: 30, resta: 0 } },
  },
});
/** El juego de verdad. */
const motorCompleto = crearMotor(contenido);

/**
 * Cómo trata a la gente. `claro` da la primera respuesta, que suele ser la sensata, e informa a
 * dirección; `optimista` promete y tranquiliza; `callado` no contesta a nadie.
 */
export const TRATOS = ['claro', 'optimista', 'callado'] as const;
export type Trato = (typeof TRATOS)[number];
const CADA_CUANTO_INFORMA = 75;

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
  private readonly motor: Motor;
  private readonly trato: Trato | undefined;
  constructor(codigo: string, trato?: Trato) {
    this.trato = trato;
    this.motor = trato ? motorCompleto : motorTecnico;
    this.p = this.motor.crearPartida(codigo, 'con_cafe');
  }
  decidir(d: Decision): void {
    this.p = this.motor.aplicar(this.p, d);
  }
  /** Contesta a quien espera y, si toca, da noticias. Si no, deja pasar el tiempo. */
  seguir(): void {
    const pendiente = this.p.pendientes[0];
    if (this.trato && this.trato !== 'callado' && pendiente) {
      const { conversacion } = pendiente;
      this.decidir({ tipo: 'hablar', conversacion, respuesta: this.elegir(conversacion) });
      return;
    }
    const callado = this.p.minuto - (this.p.informado.direccion ?? contenido.ajustes.inicio);
    if (this.trato === 'claro' && callado >= CADA_CUANTO_INFORMA) {
      const noticias = this.motor
        .opciones(this.p)
        .find(
          (o) =>
            o.disponible &&
            o.decision.tipo === 'hablar' &&
            o.decision.conversacion === 'direccion.noticias',
        );
      if (noticias) {
        this.decidir(noticias.decision);
        return;
      }
    }
    this.decidir({ tipo: 'adelante' });
  }
  private elegir(id: string): number {
    if (this.trato === 'claro') return 0;
    const respuestas = contenido.conversaciones.find((c) => c.id === id)?.respuestas ?? [];
    const i = respuestas.findIndex((x) => x.postura === 'prometer' || x.postura === 'tranquilizar');
    return Math.max(0, i);
  }
  /** Reparte acciones entre quien esté libre y espera a que terminen todas. */
  hacer(...acciones: AccionId[]): void {
    for (const accion of acciones) {
      if (this.p.fin) return;
      const libres = this.motor
        .opciones(this.p)
        .filter(
          (o) => o.disponible && o.decision.tipo === 'asignar' && o.decision.accion === accion,
        );
      // Iker es el único que puede con lo difícil: se le deja libre si otra persona puede hacerlo.
      const opcion =
        libres.find((o) => 'persona' in o.decision && o.decision.persona !== 'iker') ?? libres[0];
      if (opcion) this.decidir(opcion.decision);
    }
    while (!this.p.fin && Object.values(this.p.equipo).some((e) => e.tarea)) {
      this.seguir();
    }
  }
  get sospecha(): [CausaId, number] {
    const [primera] = Object.entries(this.motor.ver(this.p).certeza).sort((a, b) => b[1] - a[1]);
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
      this.decidir({ tipo: 'fijar_causa', causa });
    }
    if (frena) this.hacer(frena);
    this.hacer(arregla);
    return this.p.recuperado;
  }
}

/** Sin `trato` se juega como en el prototipo: solo la parte técnica. */
export function jugar(codigo: string, estrategia: Estrategia, trato?: Trato): Partida {
  const j = new Jugador(codigo, trato);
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
  while (!j.p.fin) {
    // Quien trata bien a la gente no se va dejándola con la palabra en la boca.
    const acabado = j.p.recuperado && (!trato || trato === 'callado' || !j.p.pendientes.length);
    if (acabado) j.decidir({ tipo: 'cerrar' });
    else j.seguir();
  }
  return j.p;
}

export type Resumen = {
  partidas: number;
  coste: number;
  recuperadas: number;
  aciertos: number;
  cierre: number;
  relevos: number;
  confianza: number;
};

const FINALES = new Set<string>(['cierre', 'relevo', 'fin_jornada']);

/** Media por causa y estrategia sobre los primeros `cuantos` códigos. */
export function simular(
  estrategia: Estrategia,
  cuantos: number,
  trato?: Trato,
): Map<CausaId, Resumen> {
  const total = new Map<CausaId, Resumen>();
  for (let i = 0; i < cuantos; i++) {
    const { fin, registro } = jugar(codigoNumero(i), estrategia, trato);
    if (!fin) throw new Error('La partida no terminó');
    const r = total.get(fin.causa) ?? {
      partidas: 0,
      coste: 0,
      recuperadas: 0,
      aciertos: 0,
      cierre: 0,
      relevos: 0,
      confianza: 0,
    };
    r.partidas++;
    r.coste += fin.coste.total;
    r.recuperadas += Number(fin.recuperado);
    r.aciertos += Number(fin.acertada);
    r.cierre += registro.find((x) => FINALES.has(x.tipo))?.minuto ?? 0;
    r.relevos += Number(fin.motivo === 'relevo');
    r.confianza += fin.confianza.direccion;
    total.set(fin.causa, r);
  }
  for (const r of total.values()) {
    for (const k of ['coste', 'recuperadas', 'aciertos', 'cierre', 'relevos', 'confianza'] as const)
      r[k] /= r.partidas;
  }
  return total;
}

/** Reparte los códigos por todo el espacio, en lugar de usar los primeros. */
export const codigoNumero = (i: number): string => codigoDe(i * 7919 + 13, contenido.version);
