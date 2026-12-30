import { describe, expect, it } from 'vitest';
import { contenido } from '../src/contenido/index.ts';
import {
  codigoDe,
  crearMotor,
  type CausaId,
  type Partida,
  type Publico,
} from '../src/motor/index.ts';

const motor = crearMotor(contenido);
const { promesaCumplida, promesaRota } = contenido.ajustes.confianza;

function martes(cumple: (o: Partida['oculto']) => boolean): Partida {
  for (let i = 0; i < 20_000; i++) {
    const p = motor.crearPartida(codigoDe(i, contenido.version), 'con_cafe');
    if (cumple(p.oculto)) return p;
  }
  throw new Error('No hay ningún martes así');
}
const con = (causa: CausaId) => martes((o) => o.causa === causa && !o.copiaMala);
const decir = (p: Partida, conversacion: string, respuesta: number) =>
  motor.aplicar(p, { tipo: 'hablar', conversacion, respuesta });
/** Avanza sin contestar a nadie hasta que se cumpla algo. */
function hasta(p: Partida, cumple: (p: Partida) => boolean): Partida {
  for (let i = 0; i < 300 && !cumple(p); i++) p = motor.aplicar(p, { tipo: 'adelante' });
  expect(cumple(p)).toBe(true);
  return p;
}
const espera = (id: string) => (p: Partida) => p.pendientes.some((x) => x.conversacion === id);
const sucesos = (p: Partida, tipo: string) => p.registro.filter((s) => s.tipo === tipo);
const confianza = (p: Partida, quien: Publico) => p.confianza[quien];

describe('conversaciones', () => {
  it('Lola espera respuesta desde el primer minuto', () => {
    const p = con('proveedor');
    expect(p.pendientes.map((x) => x.conversacion)).toEqual(['lola.aviso']);
    expect(motor.opciones(p).filter((o) => o.decision.tipo === 'hablar')).toHaveLength(3);
  });

  it('hablar cuesta tiempo y el equipo sigue trabajando mientras', () => {
    let p = motor.aplicar(con('proveedor'), {
      tipo: 'asignar',
      persona: 'lola',
      accion: 'llamar_proveedor',
    });
    p = hasta(p, espera('nuria.cuanto_falta'));
    const antes = p.minuto;
    p = decir(p, 'nuria.cuanto_falta', 0);
    expect(p.minuto).toBe(antes + 10);
    expect(p.pizarra.some((e) => e.pista === 'averia_publicada')).toBe(true);
  });

  it('no se puede hablar mientras se ayuda a alguien', () => {
    let p = motor.aplicar(con('proveedor'), {
      tipo: 'asignar',
      persona: 'iker',
      accion: 'mirar_accesos',
    });
    p = motor.aplicar(p, { tipo: 'ayudar', persona: 'iker' });
    expect(() => decir(p, 'lola.aviso', 0)).toThrow('ayudando');
  });

  it('una respuesta puede abrir otra conversación', () => {
    const p = decir(con('proveedor'), 'lola.aviso', 0);
    expect(p.pendientes.some((x) => x.conversacion === 'lola.desde_cuando')).toBe(true);
  });

  it('quien espera demasiado actúa por su cuenta', () => {
    const p = hasta(con('secuestro'), (x) => sucesos(x, 'sin_respuesta').length > 0);
    expect(sucesos(p, 'sin_respuesta')[0]?.sobre).toBe('lola.paco');
    expect(p.pruebas).toBe('borradas');
  });

  it('preguntar a tiempo da una pista de verdad; un rumor no cuenta hasta comprobarlo', () => {
    const p = decir(con('secuestro'), 'lola.aviso', 0);
    const rumor = p.pizarra.find((e) => e.pista === 'version_nueva');
    expect(rumor?.estado).toBe('rumor');
    const { certeza } = motor.ver(p);
    expect(new Set(Object.values(certeza)).size).toBe(1);
    const visto = decir(hasta(p, espera('lola.paco')), 'lola.paco', 0);
    const pista = visto.pizarra.find((e) => e.pista === 'archivos_raros');
    expect(pista?.estado).toBe(visto.oculto.pistas['archivos_raros'] ? 'hallada' : 'descartada');
  });

  it('comprobar un rumor lo sustituye', () => {
    let p = decir(con('proveedor'), 'lola.aviso', 0);
    p = motor.aplicar(p, { tipo: 'asignar', persona: 'iker', accion: 'mirar_cambios' });
    p = hasta(p, (x) => !x.equipo['iker']?.tarea);
    const entradas = p.pizarra.filter((e) => e.pista === 'version_nueva');
    expect(entradas).toHaveLength(1);
    expect(entradas[0]?.estado).not.toBe('rumor');
  });
});

describe('promesas y confianza', () => {
  it('una promesa incumplida cuesta confianza y tiene consecuencias', () => {
    let p = decir(hasta(con('proveedor'), espera('nuria.cuanto_falta')), 'nuria.cuanto_falta', 1);
    const antes = confianza(p, 'direccion');
    p = hasta(p, (x) => sucesos(x, 'promesa_rota').some((s) => s.sobre === 'direccion'));
    expect(confianza(p, 'direccion')).toBe(antes + promesaRota);
    expect(espera('nuria.promesa_rota')(p)).toBe(true);
    const reclama = p.registro.findLast((s) => s.sobre === 'nuria.promesa_rota');
    expect(p.registro[reclama?.porque[0] ?? -1]?.tipo).toBe('promesa_rota');
  });

  it('dar noticias a tiempo cumple la promesa', () => {
    let p = decir(hasta(con('proveedor'), espera('nuria.cuanto_falta')), 'nuria.cuanto_falta', 0);
    const antes = confianza(p, 'direccion');
    p = decir(p, 'direccion.noticias', 0);
    expect(p.promesas.find((x) => x.a === 'direccion')?.cumplida).toBe(true);
    expect(confianza(p, 'direccion')).toBe(antes + promesaCumplida + 3);
    const vence = p.promesas.find((x) => x.a === 'direccion')?.vence ?? 0;
    p = hasta(p, (x) => x.minuto > vence);
    expect(sucesos(p, 'promesa_rota').some((s) => s.sobre === 'direccion')).toBe(false);
  });

  it('recuperar el servicio antes de la hora cumple lo prometido', () => {
    let p = decir(con('proveedor'), 'lola.aviso', 1);
    p = motor.aplicar(p, { tipo: 'asignar', persona: 'iker', accion: 'volver_version' });
    p = decir(hasta(p, espera('nuria.cuanto_falta')), 'nuria.cuanto_falta', 1);
    p = hasta(p, (x) => x.promesas.some((y) => y.a === 'direccion' && y.cumplida !== undefined));
    expect(p.recuperado).toBe(true);
    expect(p.promesas.find((x) => x.a === 'direccion')?.cumplida).toBe(true);
  });

  it('«está controlado» solo se vuelve en contra si no lo estaba', () => {
    const responder = (causa: CausaId) =>
      decir(hasta(con(causa), espera('nuria.cuanto_falta')), 'nuria.cuanto_falta', 2);
    const secuestro = responder('secuestro');
    const proveedor = responder('proveedor');
    const programada = (p: Partida) =>
      p.agenda.some((c) => c.tipo === 'conversacion' && c.id === 'nuria.no_estaba_controlado');
    expect(programada(secuestro)).toBe(true);
    expect(programada(proveedor)).toBe(false);
    // En el momento, nada lo delata.
    expect(motor.ver(secuestro).animo).toEqual(motor.ver(proveedor).animo);
    expect(motor.ver(secuestro)).not.toHaveProperty('confianza');
  });

  it('sin noticias, dirección pierde la paciencia y acaba tomando el mando', () => {
    let p = con('secuestro');
    while (!p.fin) p = motor.aplicar(p, { tipo: 'adelante' });
    expect(p.fin.motivo).toBe('relevo');
    expect(p.fin.confianza.direccion).toBe(0);
    // Aunque el jugador ya no decida, el daño sigue contando hasta las 19:30.
    expect(sucesos(p, 'relevo')).toHaveLength(1);
    expect(p.minuto).toBe(contenido.ajustes.fin);
  });

  it('atender a la gente evita el relevo', () => {
    let p = con('secuestro');
    while (!p.fin) {
      const hablar = p.pendientes[0];
      if (hablar) p = decir(p, hablar.conversacion, 0);
      else {
        const callado = p.minuto - (p.informado.direccion ?? contenido.ajustes.inicio);
        const puede = motor
          .opciones(p)
          .some(
            (o) => o.decision.tipo === 'hablar' && o.decision.conversacion === 'direccion.noticias',
          );
        p =
          callado > 60 && puede
            ? decir(p, 'direccion.noticias', 1)
            : motor.aplicar(p, { tipo: 'adelante' });
      }
    }
    expect(p.fin.motivo).toBe('fin_jornada');
    // Diez horas sin resolverlo cansan a cualquiera, pero informar mantiene el puesto.
    expect(p.fin.confianza.direccion).toBeGreaterThan(20);
  });
});

describe('guion', () => {
  it('todas las conversaciones pueden aparecer en alguna partida', () => {
    const vistas = new Set<string>();
    for (let i = 0; i < 1500 && vistas.size < contenido.conversaciones.length; i++) {
      let p = motor.crearPartida(codigoDe(i * 37, contenido.version), 'con_cafe');
      for (let paso = 0; paso < 80 && !p.fin; paso++) {
        const opciones = motor
          .opciones(p)
          .filter(
            (o) =>
              o.disponible && o.decision.tipo !== 'cerrar' && o.decision.tipo !== 'fijar_causa',
          );
        const hablar = opciones.filter((o) => o.decision.tipo === 'hablar');
        for (const o of hablar)
          if (o.decision.tipo === 'hablar') vistas.add(o.decision.conversacion);
        // Responde casi siempre, encarga cosas a menudo y deja pasar el tiempo.
        const n = (i * 31 + paso * 17) % 100;
        const grupo = n < 45 && hablar.length ? hablar : n < 70 ? opciones : [];
        const elegida = grupo[(i * 13 + paso * 7) % Math.max(1, grupo.length)];
        p = motor.aplicar(p, elegida?.decision ?? { tipo: 'adelante' });
      }
    }
    expect(contenido.conversaciones.map((c) => c.id).filter((id) => !vistas.has(id))).toEqual([]);
  });
});
