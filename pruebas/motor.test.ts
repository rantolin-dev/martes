import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { contenido } from '../src/contenido/index.ts';
import { codigoDe, crearMotor, type CausaId, type Partida } from '../src/motor/index.ts';

const completo = crearMotor(contenido);
/** Sin conversaciones, para probar el reloj y el incidente por separado. */
const motor = crearMotor({ ...contenido, conversaciones: [] });
const { ajustes } = contenido;

/** Primer martes que cumple una condición. */
function martes(cumple: (o: Partida['oculto']) => boolean): Partida {
  for (let i = 0; i < 20_000; i++) {
    const p = motor.crearPartida(codigoDe(i, contenido.version), 'con_cafe');
    if (cumple(p.oculto)) return p;
  }
  throw new Error('No hay ningún martes así');
}
const con = (causa: CausaId, copiaMala = false) =>
  martes((o) => o.causa === causa && o.copiaMala === copiaMala);
const asignar = (p: Partida, persona: string, accion: string) =>
  motor.aplicar(p, { tipo: 'asignar', persona, accion });
const adelante = (p: Partida) => motor.aplicar(p, { tipo: 'adelante' });
/** Encarga una acción y espera a que esa persona termine. */
function hacer(p: Partida, persona: string, accion: string): Partida {
  p = asignar(p, persona, accion);
  while (p.equipo[persona]?.tarea && !p.fin) p = adelante(p);
  return p;
}
const tipos = (p: Partida) => p.registro.map((s) => s.tipo);

/** Partida jugada al azar hasta el final, guiada por fast-check. */
function partidaCualquiera(numero: number, elecciones: number[]): Partida {
  let p = completo.crearPartida(codigoDe(numero, contenido.version), 'con_cafe');
  for (const n of elecciones) {
    const disponibles = completo.opciones(p).filter((o) => o.disponible);
    if (!disponibles.length) break;
    p = completo.aplicar(p, disponibles[n % disponibles.length]!.decision);
  }
  return p;
}
const cualquiera = [
  fc.nat({ max: 1_000_000 }),
  fc.array(fc.nat({ max: 10_000 }), { maxLength: 60 }),
] as const;

describe('tiempo y equipo', () => {
  it('el reloj solo avanza al pulsar «adelante», hasta lo primero que ocurra', () => {
    let p = con('proveedor');
    p = asignar(p, 'lola', 'llamar_proveedor'); // 20 min
    p = asignar(p, 'iker', 'mirar_accesos'); // 40 min
    expect(p.minuto).toBe(ajustes.inicio);
    p = adelante(p);
    expect(p.minuto).toBe(ajustes.inicio + 20);
    expect(p.equipo['lola']?.tarea).toBeUndefined();
    expect(p.equipo['iker']?.tarea).toBeDefined();
    expect(adelante(p).minuto).toBe(ajustes.inicio + 40);
  });

  it('una persona hace una cosa a la vez y cancelar pierde el tiempo', () => {
    let p = asignar(con('proveedor'), 'iker', 'mirar_accesos');
    expect(() => asignar(p, 'iker', 'mirar_cambios')).toThrow('ocupada');
    expect(() => asignar(p, 'lola', 'mirar_accesos')).toThrow('no existe');
    p = asignar(p, 'lola', 'llamar_proveedor');
    p = motor.aplicar(adelante(p), { tipo: 'cancelar', persona: 'iker' });
    expect(p.pizarra.some((e) => e.pista === 'entradas_madrugada')).toBe(false);
    expect(p.minuto).toBe(ajustes.inicio + 20);
  });

  it('ayudar acorta lo que queda y solo se puede ayudar a una persona', () => {
    let p = asignar(con('proveedor'), 'iker', 'mirar_accesos');
    p = asignar(p, 'lola', 'mirar_correo');
    p = motor.aplicar(p, { tipo: 'ayudar', persona: 'iker' });
    expect(p.equipo['iker']?.tarea?.hasta).toBe(ajustes.inicio + 30);
    expect(() => motor.aplicar(p, { tipo: 'ayudar', persona: 'lola' })).toThrow('ya_ayudas');
  });

  it('quien está agotado tarda más', () => {
    const p = structuredClone(con('proveedor'));
    p.equipo['iker']!.cansancio = 95;
    const minutos = (persona: string) =>
      motor
        .opciones(p)
        .find(
          (o) =>
            o.decision.tipo === 'asignar' &&
            o.decision.persona === persona &&
            o.decision.accion === 'llamar_proveedor',
        )?.minutos;
    expect(minutos('lola')).toBe(20);
    expect(minutos('iker')).toBe(25);
  });
});

describe('incidente', () => {
  it('buscar deja en la pizarra lo hallado y lo descartado', () => {
    const p = hacer(con('proveedor'), 'lola', 'mirar_equipo');
    expect(p.pizarra.map((e) => e.pista)).toEqual(['archivos_raros', 'nota_rescate']);
    for (const e of p.pizarra) {
      expect(e.estado).toBe(p.oculto.pistas[e.pista] ? 'hallada' : 'descartada');
    }
  });

  it('reiniciar borra pruebas, salvo que se hayan copiado antes', () => {
    const p = con('secuestro');
    const sinCopiar = hacer(hacer(p, 'iker', 'reiniciar'), 'lola', 'mirar_equipo');
    expect(sinCopiar.pizarra.every((e) => e.estado === 'perdida')).toBe(true);
    const copiadas = hacer(hacer(p, 'lola', 'copiar_pruebas'), 'iker', 'reiniciar');
    expect(
      hacer(copiadas, 'lola', 'mirar_equipo').pizarra.some((e) => e.estado === 'perdida'),
    ).toBe(false);
  });

  it('recuperar sin contener provoca una recaída; después de contener, funciona', () => {
    const p = con('secuestro');
    const mal = hacer(p, 'iker', 'restaurar_copias');
    expect(mal.recuperado).toBe(false);
    expect(tipos(mal)).toContain('recaida');
    const bien = hacer(hacer(p, 'iker', 'aislar_red'), 'iker', 'restaurar_copias');
    expect(bien.recuperado).toBe(true);
    expect(motor.ver(bien).servicio).toBe(100);
  });

  it('volver a conectar la red antes de recuperar reabre el ataque', () => {
    const p = hacer(hacer(con('secuestro'), 'iker', 'aislar_red'), 'lola', 'reconectar_red');
    expect(p.oculto.contenido).toBe(false);
    expect(tipos(p)).toContain('reabierto');
  });

  it('con un fallo del proveedor, aislar no ayuda y cuesta servicio', () => {
    const p = hacer(con('proveedor'), 'iker', 'aislar_red');
    expect(p.oculto.alcance).toBe(0);
    expect(motor.ver(p).servicio).toBe(ajustes.servicioAislado);
    expect(hacer(p, 'iker', 'volver_version').recuperado).toBe(true);
  });

  it('una copia defectuosa sorprende si no se probó, y probarla ahorra tiempo', () => {
    const p = hacer(con('secuestro', true), 'iker', 'aislar_red');
    const sorpresa = hacer(p, 'iker', 'restaurar_copias');
    expect(tipos(sorpresa)).toContain('copia_defectuosa');
    expect(sorpresa.minuto - p.minuto).toBe(150 + ajustes.minutosCopiaMala);
    const probada = hacer(p, 'lola', 'probar_copia');
    expect(probada.copia).toBe('mala');
    expect(tipos(hacer(probada, 'iker', 'restaurar_copias'))).not.toContain('copia_defectuosa');
  });

  it('el camión de las 14:00 depende del servicio', () => {
    let vacio = con('proveedor');
    while (vacio.minuto < ajustes.camion.minuto) vacio = adelante(vacio);
    expect(tipos(vacio)).toContain('camion_vacio');
    let cargado = hacer(con('proveedor'), 'lola', 'trabajar_papel');
    while (cargado.minuto < ajustes.camion.minuto) cargado = adelante(cargado);
    expect(tipos(cargado)).toContain('camion_cargado');
  });

  it('cerrar sin haberlo resuelto cobra el resto del día', () => {
    const { fin } = motor.aplicar(con('secuestro'), { tipo: 'cerrar' });
    const horas = (ajustes.fin - ajustes.inicio) / 60;
    expect(fin?.recuperado).toBe(false);
    expect(fin?.coste.servicio).toBe(Math.round(horas * 0.4 * ajustes.eurosHora));
    expect(fin?.coste.alcance).toBeGreaterThan(60_000);
  });
});

describe('propiedades de cualquier partida', () => {
  it('repetir las mismas decisiones da exactamente la misma partida', () => {
    fc.assert(
      fc.property(...cualquiera, (numero, elecciones) => {
        const p = partidaCualquiera(numero, elecciones);
        expect(completo.repetir(p.codigo, p.modo, p.decisiones)).toEqual(p);
      }),
      { numRuns: 150 },
    );
  });

  it('todo suceso, salvo el primero, tiene un porqué anterior a él', () => {
    fc.assert(
      fc.property(...cualquiera, (numero, elecciones) => {
        for (const s of partidaCualquiera(numero, elecciones).registro) {
          if (s.id === 0) expect(s.porque).toEqual([]);
          else expect(s.porque.length).toBeGreaterThan(0);
          for (const x of s.porque) expect(x).toBeLessThan(s.id);
        }
      }),
      { numRuns: 200 },
    );
  });

  it('siempre hay algo que hacer hasta que termina, y termina', () => {
    fc.assert(
      fc.property(...cualquiera, (numero, elecciones) => {
        let p = partidaCualquiera(numero, elecciones);
        for (let i = 0; i < 100 && !p.fin; i++) {
          expect(completo.opciones(p).some((o) => o.disponible)).toBe(true);
          p = completo.aplicar(p, { tipo: 'adelante' });
        }
        expect(p.fin).toBeDefined();
        expect(completo.opciones(p)).toEqual([]);
        expect(p.minuto).toBe(ajustes.fin);
      }),
      { numRuns: 100 },
    );
  });

  it('aplicar una decisión no cambia la partida anterior', () => {
    const p = con('secuestro');
    const copia = structuredClone(p);
    adelante(asignar(p, 'iker', 'aislar_red'));
    expect(p).toEqual(copia);
  });
});

describe('lo que se enseña no delata la causa', () => {
  const comoSiFuera = (p: Partida, causa: CausaId): Partida => {
    const otra = structuredClone(p);
    otra.oculto.causa = causa;
    otra.oculto.contenido = causa === 'proveedor';
    otra.oculto.alcance = causa === 'proveedor' ? 0 : 12;
    return otra;
  };

  it('dos martes con las mismas pistas y distinta causa se ven igual hasta intentar repararlos', () => {
    let a = comoSiFuera(con('secuestro'), 'secuestro');
    let b = comoSiFuera(a, 'proveedor');
    const pasos: [string, string][] = [
      ['iker', 'aislar_red'],
      ['lola', 'mirar_equipo'],
      ['iker', 'mirar_accesos'],
      ['iker', 'cerrar_sesiones'],
      ['lola', 'reconectar_red'],
      ['iker', 'mirar_cambios'],
    ];
    for (const [persona, accion] of pasos) {
      a = hacer(a, persona, accion);
      b = hacer(b, persona, accion);
      expect(motor.ver(b)).toEqual(motor.ver(a));
      expect(motor.opciones(b)).toEqual(motor.opciones(a));
    }
    // Por dentro sí son distintos.
    expect(b.oculto.alcance).not.toBe(a.oculto.alcance);
  });

  it('la vista no contiene datos ocultos ni huecos en el registro', () => {
    const p = hacer(hacer(con('secuestro'), 'iker', 'aislar_red'), 'lola', 'mirar_equipo');
    const vista = motor.ver(p);
    expect(vista).not.toHaveProperty('oculto');
    expect(vista).not.toHaveProperty('agenda');
    expect(vista.registro.map((s) => s.id)).toEqual(vista.registro.map((_, i) => i));
    expect(vista.registro.every((s) => s.visible)).toBe(true);
    for (const e of vista.pizarra) expect(vista.registro[e.suceso]?.sobre).toBe(e.pista);
  });
});
