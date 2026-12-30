import { describe, expect, it } from 'vitest';
import { contenido } from '../src/contenido/index.ts';
import { momentos } from '../src/interfaz/momentos.ts';
import { crearMotor, NOTAS, valorar, type NotaId, type Partida } from '../src/motor/index.ts';
import { codigoNumero, ESTRATEGIAS, jugar, TRATOS } from '../src/simulador/estrategias.ts';

const motor = crearMotor(contenido);
const partidas = ESTRATEGIAS.flatMap((e) =>
  TRATOS.flatMap((t) => Array.from({ length: 40 }, (_, i) => jugar(codigoNumero(i), e, t))),
);
const nivel = (p: Partida, id: NotaId) =>
  valorar(p, contenido).find((n) => n.id === id)?.nivel ?? -1;
const media = (ps: Partida[], id: NotaId) => ps.reduce((s, p) => s + nivel(p, id), 0) / ps.length;

describe('notas', () => {
  it('toda partida tiene las cinco, cada una con algún hecho que la explica', () => {
    for (const p of partidas) {
      const notas = valorar(p, contenido);
      expect(notas.map((n) => n.id)).toEqual([...NOTAS]);
      for (const n of notas) expect(n.hechos.length).toBeGreaterThan(0);
    }
  });

  it('cada nota se puede sacar bien y mal', () => {
    for (const id of NOTAS) {
      const niveles = new Set(partidas.map((p) => nivel(p, id)));
      expect(Math.min(...niveles), id).toBe(0);
      expect(Math.max(...niveles), id).toBe(3);
    }
  });

  it('premian lo que el juego quiere enseñar', () => {
    const con = (e: (typeof ESTRATEGIAS)[number], t: (typeof TRATOS)[number]) =>
      Array.from({ length: 150 }, (_, i) => jugar(codigoNumero(i), e, t));
    const claro = con('investigar_primero', 'claro');
    const callado = con('investigar_primero', 'callado');
    const prisas = con('prisas', 'claro');
    expect(media(claro, 'comunicacion')).toBeGreaterThan(media(callado, 'comunicacion') + 0.5);
    expect(media(claro, 'pruebas')).toBeGreaterThan(media(prisas, 'pruebas') + 0.5);
    expect(media(claro, 'contencion')).toBeGreaterThan(media(prisas, 'contencion'));
  });
});

describe('volver a un momento', () => {
  it('siempre lleva a una partida sin terminar, anterior a lo que se torció', () => {
    let probados = 0;
    for (const p of partidas) {
      for (const { suceso, antes } of momentos(p)) {
        if (antes === undefined) continue;
        const vuelta = motor.repetir(p.codigo, p.modo, p.decisiones.slice(0, antes));
        expect(vuelta.fin).toBeUndefined();
        expect(vuelta.minuto).toBeLessThanOrEqual(suceso.minuto);
        probados++;
      }
    }
    expect(probados).toBeGreaterThan(100);
  });
});

describe('el pago', () => {
  it('solo se pierde dinero si el correo estaba suplantado y se dejó pasar', () => {
    const perdidas = partidas.filter((p) => (p.fin?.coste.otros ?? 0) > 0);
    expect(perdidas.length).toBeGreaterThan(0);
    for (const p of perdidas) expect(p.fin?.causa).toBe('correo');
  });
});
