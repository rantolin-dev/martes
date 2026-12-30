/** `pnpm sim [partidas]`: cuánto cuesta cada forma de jugar, por causa. */
import { ESTRATEGIAS, simular } from './estrategias.ts';

const cuantos = Number(process.argv[2] ?? 4000);
const hora = (m: number) => `${Math.floor(m / 60)}:${String(Math.round(m) % 60).padStart(2, '0')}`;
const filas = ESTRATEGIAS.flatMap((estrategia) =>
  [...simular(estrategia, cuantos)].map(([causa, r]) => ({
    estrategia,
    causa,
    partidas: r.partidas,
    coste: `${Math.round(r.coste).toLocaleString('es-ES')} €`,
    recuperadas: `${Math.round(r.recuperadas * 100)} %`,
    aciertos: `${Math.round(r.aciertos * 100)} %`,
    cierre: hora(r.cierre),
  })),
);
console.table(filas);
