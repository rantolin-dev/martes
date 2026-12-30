import { describe, expect, it } from 'vitest';
import { codigoNumero, jugar, simular, type Estrategia } from '../src/simulador/estrategias.ts';
import { CAUSAS, type CausaId } from '../src/motor/index.ts';

/**
 * Costes medios del prototipo con el que se validó el diseño. «Al azar» queda fuera porque ahora
 * hay más acciones entre las que elegir y no es comparable. A «aislar primero» se le suman los cinco
 * minutos que ahora cuesta reconectar la red: en el prototipo era gratis.
 */
const PROTOTIPO: [Estrategia, CausaId, number][] = [
  ['aislar_primero', 'correo', 16_700 + 690],
  ['aislar_primero', 'proveedor', 4_400 + 220],
  ['aislar_primero', 'despiste', 9_900 + 510],
  ['aislar_primero', 'cuenta_olvidada', 18_500 + 800],
  ['investigar_primero', 'secuestro', 26_500],
  ['investigar_primero', 'correo', 13_600],
  ['investigar_primero', 'proveedor', 2_900],
  ['investigar_primero', 'despiste', 7_500],
  ['investigar_primero', 'cuenta_olvidada', 15_400],
  ['aislar_y_esperar', 'secuestro', 29_500],
  ['aislar_y_esperar', 'proveedor', 27_000],
];
const PARTIDAS = 8000;

describe('equilibrio', () => {
  const resultados = new Map<Estrategia, ReturnType<typeof simular>>();
  const medir = (e: Estrategia) => {
    const r = resultados.get(e) ?? simular(e, PARTIDAS);
    resultados.set(e, r);
    return r;
  };

  it.each(PROTOTIPO)('%s con %s cuesta lo previsto (±7 %%)', (estrategia, causa, previsto) => {
    const coste = medir(estrategia).get(causa)?.coste ?? 0;
    expect(Math.abs(coste / previsto - 1)).toBeLessThan(0.07);
  });

  it('ninguna de las dos formas sensatas gana de media por más del 15 %', () => {
    const media = (e: Estrategia) =>
      CAUSAS.reduce((s, c) => s + (medir(e).get(c)?.coste ?? 0), 0) / CAUSAS.length;
    const razon = media('aislar_primero') / media('investigar_primero');
    expect(Math.abs(razon - 1)).toBeLessThan(0.15);
  });

  it('aislar primero en un secuestro cuadra si no se reconecta la red por error', () => {
    // El prototipo aislaba dos veces (15 min, unos 650 €) y no sabía reabrir el ataque.
    const costes: number[] = [];
    for (let i = 0; i < PARTIDAS; i++) {
      const p = jugar(codigoNumero(i), 'aislar_primero');
      if (p.fin?.causa !== 'secuestro' || p.registro.some((s) => s.tipo === 'reabierto')) continue;
      costes.push(p.fin.coste.total);
    }
    const media = costes.reduce((a, b) => a + b, 0) / costes.length;
    expect(Math.abs(media / (14_500 - 650) - 1)).toBeLessThan(0.05);
  });

  it('pensar compensa y ninguna de las dos formas sensatas gana siempre', () => {
    const coste = (e: Estrategia, c: CausaId) => medir(e).get(c)?.coste ?? 0;
    expect(coste('aislar_primero', 'secuestro')).toBeLessThan(
      coste('investigar_primero', 'secuestro'),
    );
    expect(coste('investigar_primero', 'proveedor')).toBeLessThan(
      coste('aislar_primero', 'proveedor'),
    );
  });

  it('la causa se puede deducir al menos en el 95 % de los martes', () => {
    for (const r of medir('investigar_primero').values()) expect(r.aciertos).toBeGreaterThan(0.95);
  });
});

describe('equilibrio con conversaciones', () => {
  const PARTIDAS_CON_GENTE = 1200;
  const medir = (e: Estrategia, trato: 'claro' | 'callado', causa: CausaId) => {
    const r = simular(e, PARTIDAS_CON_GENTE, trato).get(causa);
    if (!r) throw new Error(`Sin partidas de ${causa}`);
    return r;
  };

  it('cada forma sensata de jugar sigue ganando con una causa', () => {
    const coste = (e: Estrategia, c: CausaId) => medir(e, 'claro', c).coste;
    expect(coste('aislar_primero', 'secuestro')).toBeLessThan(
      coste('investigar_primero', 'secuestro'),
    );
    expect(coste('investigar_primero', 'proveedor')).toBeLessThan(
      coste('aislar_primero', 'proveedor'),
    );
  });

  it('hablar claro compensa: cuesta menos y nadie te quita el mando', () => {
    const claro = medir('aislar_primero', 'claro', 'secuestro');
    const callado = medir('aislar_primero', 'callado', 'secuestro');
    expect(claro.coste).toBeLessThan(callado.coste * 0.6);
    expect(claro.relevos).toBeLessThan(0.02);
    expect(callado.relevos).toBeGreaterThan(0.2);
  });
});
