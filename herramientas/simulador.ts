/**
 * `pnpm sim [partidas]`: cuánto cuesta cada forma de jugar. Primero solo la parte técnica, como en
 * el prototipo; después el juego completo, con tres formas de tratar a la gente.
 */
import {
  ESTRATEGIAS,
  simular,
  TRATOS,
  type Estrategia,
  type Trato,
} from '../src/simulador/estrategias.ts';

const cuantos = Number(process.argv[2] ?? 4000);
const hora = (m: number) => `${Math.floor(m / 60)}:${String(Math.round(m) % 60).padStart(2, '0')}`;
const tabla = (estrategias: readonly Estrategia[], tratos: readonly (Trato | undefined)[]) =>
  console.table(
    estrategias.flatMap((estrategia) =>
      tratos.flatMap((trato) =>
        [...simular(estrategia, cuantos, trato)].map(([causa, r]) => ({
          estrategia,
          ...(trato && { trato }),
          causa,
          coste: `${Math.round(r.coste).toLocaleString('es-ES')} €`,
          recuperadas: `${Math.round(r.recuperadas * 100)} %`,
          aciertos: `${Math.round(r.aciertos * 100)} %`,
          cierre: hora(r.cierre),
          ...(trato && {
            relevos: `${Math.round(r.relevos * 100)} %`,
            direccion: Math.round(r.confianza),
          }),
        })),
      ),
    ),
  );

console.log('Solo la parte técnica');
tabla(ESTRATEGIAS, [undefined]);
console.log('Con conversaciones');
tabla(['aislar_primero', 'investigar_primero', 'prisas'], TRATOS);
