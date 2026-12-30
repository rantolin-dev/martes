import { describe, expect, it } from 'vitest';
import { leerContenido } from '../herramientas/leer-contenido.ts';
import { validar } from '../src/contenido/validar.ts';

/* eslint-disable @typescript-eslint/no-explicit-any -- aquí se estropean datos a propósito */
type Datos = Record<string, any>;
const erroresCon = (estropear: (d: Datos) => void): string => {
  const datos = structuredClone(leerContenido()) as Datos;
  estropear(datos);
  const r = validar(datos as never);
  return r.ok ? '' : r.errores.join('\n');
};
const conv = (d: Datos, id: string) => d['conversaciones'].find((c: Datos) => c['id'] === id);

describe('validador de contenido', () => {
  it('acepta el contenido del juego', () => {
    const r = validar(leerContenido());
    expect(r.ok ? [] : r.errores).toEqual([]);
  });

  it.each<[string, (d: Datos) => void, string]>([
    [
      'un texto vacío',
      (d) => (conv(d, 'lola.aviso').texto = ' '),
      'lola.aviso › texto: falta el texto',
    ],
    [
      'una frase que no cabe',
      (d) => (conv(d, 'lola.aviso').texto = 'a'.repeat(181)),
      'no cabe en un bocadillo',
    ],
    [
      'una respuesta sin coste',
      (d) => delete conv(d, 'lola.aviso').respuestas[0].minutos,
      'minutos',
    ],
    [
      'una conversación sin salida',
      (d) => (conv(d, 'lola.aviso').respuestas = []),
      'al menos dos respuestas',
    ],
    [
      'una respuesta que no cambia nada',
      (d) => {
        const r = conv(d, 'lola.aviso').respuestas[1];
        r.efectos = [];
      },
      'no cambia nada',
    ],
    [
      'una pista que no existe',
      (d) => (d['acciones'][0].efecto.pistas = ['humo']),
      'no existe la pista «humo»',
    ],
    [
      'un enlace roto',
      (d) => (conv(d, 'lola.aviso').respuestas[0].sigue = 'lola.nada'),
      'no existe la conversación «lola.nada»',
    ],
    [
      'una conversación a la que nadie llega',
      (d) => delete conv(d, 'lola.aviso').respuestas[0].sigue,
      'lola.desde_cuando: nadie la abre',
    ],
    [
      'un identificador repetido',
      (d) => d['pistas'].push(d['pistas'][0]),
      'identificador repetido',
    ],
    [
      'una probabilidad imposible',
      (d) => (d['pistas'][0].segun.secuestro = 1.4),
      'archivos_raros › segun › secuestro',
    ],
    ['una causa sin remedio', (d) => (d['causas'][0].detienen = []), 'no hay nada que la detenga'],
    [
      'una tarea para quien no las hace',
      (d) => d['acciones'][0].puede.push('nuria'),
      '«nuria» no acepta tareas',
    ],
    [
      'una marca sin consecuencias',
      (d) => conv(d, 'lola.aviso').respuestas[1].efectos.push({ marca: 'nada' }),
      'no tiene consecuencias',
    ],
    [
      'una hora mal escrita',
      (d) => (conv(d, 'lola.paco').cuando.desde = '9h20'),
      'la hora debe ser como',
    ],
    [
      'un efecto inventado',
      (d) => conv(d, 'lola.aviso').respuestas[1].efectos.push({ magia: 1 }),
      'respuestas › 1 › efectos',
    ],
    [
      'un efecto inmediato que delata lo oculto',
      (d) =>
        conv(d, 'lola.aviso').respuestas[1].efectos.push({
          si: { oculto: 'contenido' },
          entonces: [{ confianza: { quien: 'direccion', suma: 5 } }],
        }),
      'delata algo oculto',
    ],
  ])('detecta %s', (_nombre, estropear, esperado) => {
    expect(erroresCon(estropear)).toContain(esperado);
  });
});
