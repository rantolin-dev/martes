import { describe, expect, it } from 'vitest';
import { contenido } from '../src/contenido/incidente.ts';
import { crearAzar } from '../src/motor/azar.ts';
import { codigoDe, crearMotor, leerCodigo, TOTAL_CODIGOS } from '../src/motor/index.ts';

const motor = crearMotor(contenido);

describe('azar con semilla', () => {
  it('repite la misma serie y separa los propósitos', () => {
    const serie = (texto: string, proposito: string) => {
      const azar = crearAzar(texto, proposito);
      return Array.from({ length: 5 }, () => azar.siguiente());
    };
    expect(serie('a', 'causa')).toEqual(serie('a', 'causa'));
    expect(serie('a', 'causa')).not.toEqual(serie('a', 'pistas'));
    expect(serie('a', 'causa')).not.toEqual(serie('b', 'causa'));
  });

  it('se reparte de forma uniforme', () => {
    const azar = crearAzar('uniforme', 'prueba');
    const cubos = Array<number>(10).fill(0);
    for (let i = 0; i < 50_000; i++) cubos[Math.floor(azar.siguiente() * 10)]! += 1;
    for (const n of cubos) expect(Math.abs(n - 5000)).toBeLessThan(350);
  });
});

describe('código de partida', () => {
  it('va y vuelve, y no se repite', () => {
    const vistos = new Set<string>();
    for (let i = 0; i < 10_000; i++) {
      const codigo = codigoDe(i * 97, 1);
      expect(leerCodigo(codigo, 1)).toEqual({ ok: true, codigo });
      vistos.add(codigo);
    }
    expect(vistos.size).toBe(10_000);
    expect(codigoDe(TOTAL_CODIGOS, 1)).toBe(codigoDe(0, 1));
  });

  it('perdona minúsculas, espacios y letras que se confunden', () => {
    expect(leerCodigo('  martes-1-4f7k ', 1)).toEqual({ ok: true, codigo: 'MARTES-1-4F7K' });
    expect(leerCodigo('MARTES-1-OIL0', 1)).toEqual({ ok: true, codigo: 'MARTES-1-0110' });
  });

  it('explica por qué no vale', () => {
    expect(leerCodigo('lunes', 1)).toEqual({ ok: false, motivo: 'formato' });
    expect(leerCodigo('MARTES-1-4F7U', 1)).toEqual({ ok: false, motivo: 'formato' });
    expect(leerCodigo('MARTES-2-4F7K', 1)).toEqual({ ok: false, motivo: 'otra_version' });
    expect(() => motor.crearPartida('MARTES-2-4F7K', 'con_cafe')).toThrow('otra_version');
  });
});

describe('crear un martes', () => {
  it('10.000 códigos dan martes válidos y repetibles', () => {
    const causas = new Map<string, number>();
    let copiasMalas = 0;
    for (let i = 0; i < 10_000; i++) {
      const codigo = codigoDe(i * 101 + 7, contenido.version);
      const p = motor.crearPartida(codigo, 'con_cafe');
      if (i % 20 === 0) expect(motor.crearPartida(codigo, 'con_cafe')).toEqual(p);
      expect(Object.keys(p.oculto.pistas)).toHaveLength(contenido.pistas.length);
      causas.set(p.oculto.causa, (causas.get(p.oculto.causa) ?? 0) + 1);
      copiasMalas += Number(p.oculto.copiaMala);
    }
    expect(causas.size).toBe(contenido.causas.length);
    for (const n of causas.values()) {
      expect(Math.abs(n / 10_000 - 1 / contenido.causas.length)).toBeLessThan(0.02);
    }
    expect(copiasMalas / 10_000).toBeCloseTo(contenido.ajustes.probCopiaMala, 1);
  });

  it('las pistas salen con la frecuencia prevista', () => {
    const cuenta = { total: 0, archivos: 0 };
    for (let i = 0; i < 6000; i++) {
      const { oculto } = motor.crearPartida(codigoDe(i * 53, contenido.version), 'con_cafe');
      if (oculto.causa !== 'secuestro') continue;
      cuenta.total++;
      cuenta.archivos += Number(oculto.pistas['archivos_raros']);
    }
    expect(cuenta.archivos / cuenta.total).toBeCloseTo(0.95, 1);
  });

  it('añadir una pista no cambia los martes que ya existían', () => {
    const ampliado = crearMotor({
      ...contenido,
      pistas: [{ ...contenido.pistas[0]!, id: 'pista_nueva' }, ...contenido.pistas],
    });
    for (let i = 0; i < 300; i++) {
      const codigo = codigoDe(i * 311, contenido.version);
      const antes = motor.crearPartida(codigo, 'con_cafe').oculto;
      const despues = ampliado.crearPartida(codigo, 'con_cafe').oculto;
      expect(despues.causa).toBe(antes.causa);
      expect(despues.pistas).toMatchObject(antes.pistas);
    }
  });
});
