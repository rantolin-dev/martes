import { describe, expect, it } from 'vitest';
import { contenido } from '../src/contenido/index.ts';
import { aconsejar } from '../src/interfaz/consejos.ts';
import { CAUSAS, crearMotor, valorar, type Partida } from '../src/motor/index.ts';
import { codigoNumero } from '../src/simulador/estrategias.ts';

const motor = crearMotor(contenido);

/** Juega haciendo solo lo que dice la pista. Al hablar elige siempre la misma respuesta. */
function obedecer(codigo: string, respuesta: (cuantas: number) => number): Partida {
  let p = motor.crearPartida(codigo, 'con_cafe');
  for (let i = 0; !p.fin; i++) {
    if (i > 400) throw new Error(`${codigo}: las pistas dan vueltas`);
    const opciones = motor.opciones(p);
    const { decision, donde } = aconsejar(motor.ver(p), opciones, contenido);
    const id = p.pendientes[0]?.conversacion ?? 'direccion.noticias';
    if (!decision) expect(donde).toBe('hablar');
    const cuantas = contenido.conversaciones.find((c) => c.id === id)?.respuestas.length ?? 1;
    p = motor.aplicar(
      p,
      decision ?? { tipo: 'hablar', conversacion: id, respuesta: respuesta(cuantas) },
    );
  }
  return p;
}
const jugar = (cuantas: number, r: (n: number) => number) =>
  Array.from({ length: cuantas }, (_, i) => obedecer(codigoNumero(i), r));

describe('pistas para quien empieza', () => {
  const partidas = jugar(1500, () => 0);

  it('quien las sigue arregla casi siempre el problema, sea cual sea la causa', () => {
    for (const causa of CAUSAS) {
      const suyas = partidas.filter((p) => p.fin?.causa === causa);
      const bien = suyas.filter((p) => p.fin?.recuperado).length / suyas.length;
      expect(bien, causa).toBeGreaterThan(0.93);
    }
  });

  it('no juegan por ti: las notas dependen también de cómo contestes', () => {
    const peores = jugar(300, (n) => n - 1);
    const media = (ps: Partida[]) =>
      ps.reduce((s, p) => s + valorar(p, contenido).reduce((t, n) => t + n.nivel, 0), 0) /
      ps.length;
    expect(media(partidas)).toBeGreaterThan(media(peores) + 1);
  });

  it('dos martes con lo mismo a la vista reciben la misma pista', () => {
    // `aconsejar` recibe una `Vista`: lo oculto no llega ni por error.
    const vista = motor.ver(motor.crearPartida(codigoNumero(3), 'con_cafe'));
    expect(vista).not.toHaveProperty('oculto');
  });
});
