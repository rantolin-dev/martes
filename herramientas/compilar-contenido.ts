/** `pnpm contenido`: valida los YAML y genera el JSON que usa el juego. */
import { writeFileSync } from 'node:fs';
import { validar } from '../src/contenido/validar.ts';
import { leerContenido } from './leer-contenido.ts';

const r = validar(leerContenido());
if (!r.ok) {
  console.error(`El contenido tiene ${r.errores.length} errores:\n  ${r.errores.join('\n  ')}`);
  process.exit(1);
}
writeFileSync(
  new URL('../src/contenido/generado.json', import.meta.url),
  JSON.stringify(r.contenido),
);
const { conversaciones } = r.contenido;
const respuestas = conversaciones.reduce((n, c) => n + c.respuestas.length, 0);
console.log(
  `Contenido válido: ${conversaciones.length} conversaciones y ${respuestas} respuestas.`,
);
