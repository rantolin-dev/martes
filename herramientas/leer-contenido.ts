import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import type { Crudo } from '../src/contenido/validar.ts';

const datos = fileURLToPath(new URL('../src/contenido/datos/', import.meta.url));
const leer = (archivo: string): unknown => parse(readFileSync(datos + archivo, 'utf8'));

export function leerContenido(): Crudo {
  return {
    causas: leer('causas.yaml'),
    pistas: leer('pistas.yaml'),
    acciones: leer('acciones.yaml'),
    personas: leer('personas.yaml'),
    ajustes: leer('ajustes.yaml'),
    conversaciones: readdirSync(`${datos}conversaciones`)
      .filter((a) => a.endsWith('.yaml'))
      .sort()
      .flatMap((a) => leer(`conversaciones/${a}`) as unknown[]),
  };
}
