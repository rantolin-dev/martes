import { rect, type Color, type Pincel } from './pincel.ts';

export type Aspecto = {
  pelo: Color;
  ropa: Color;
  sombra: Color;
  piel?: 'piel' | 'mar';
  melena?: boolean;
  gafas?: boolean;
  barba?: boolean;
};

export const ASPECTO: Record<string, Aspecto> = {
  lola: { pelo: 'nar', ropa: 'oro', sombra: 'amb', melena: true },
  iker: { pelo: 'marO', ropa: 'cel', sombra: 'az' },
  nuria: { pelo: 'marO', ropa: 'rojoO', sombra: 'bur', melena: true },
  ramon: { pelo: 'gC', ropa: 'mor', sombra: 'bur', gafas: true },
  inigo: { pelo: 'neg', ropa: 'ver', sombra: 'verO', piel: 'mar', gafas: true },
  tomas: { pelo: 'neg', ropa: 'azO', sombra: 'noche', barba: true },
  paco: { pelo: 'gO', ropa: 'nar', sombra: 'nj' },
};

export type Gesto = 'quieto' | 'teclea' | 'habla' | 'alza';

/** Figura de 16 × 26 puntos. `f` es el fotograma y `fase` evita que todos respiren a la vez. */
export function figura(
  d: Pincel,
  x: number,
  y: number,
  a: Aspecto,
  f: number,
  {
    gesto = 'quieto',
    sentada = false,
    fase = 0,
  }: { gesto?: Gesto; sentada?: boolean; fase?: number } = {},
): void {
  const piel = a.piel ?? 'piel';
  const ciclo = (f + fase) % 8;
  const respira = ciclo >= 3 && ciclo <= 5 ? 1 : 0;
  const y0 = y + (sentada ? 3 : 0) + respira;

  rect(d, x + 3, y0 - 1, 10, 11, 'neg');
  rect(d, x + 4, y0, 8, 9, piel);
  rect(d, x + 9, y0 + 2, 3, 7, piel === 'mar' ? 'marO' : 'tie');
  rect(d, x + 4, y0 - 1, 9, 3, a.pelo);
  rect(d, x + 10, y0 + 1, 3, a.melena ? 10 : 4, a.pelo);
  if (a.melena) rect(d, x + 3, y0 + 1, 1, 6, a.pelo);
  if (ciclo !== 7) {
    rect(d, x + 5, y0 + 4, 1, 1, 'neg');
    rect(d, x + 8, y0 + 4, 1, 1, 'neg');
  }
  if (a.gafas) rect(d, x + 4, y0 + 3, 6, 1, 'gC');
  if (a.barba) rect(d, x + 4, y0 + 7, 6, 2, a.pelo);
  if (gesto === 'habla' && f % 2 === 0) rect(d, x + 5, y0 + 6, 3, 2, 'rojoO');
  else if (!a.barba) rect(d, x + 5, y0 + 7, 3, 1, 'marO');

  const yb = y0 + 10;
  rect(d, x + 1, yb - 1, 14, 11, 'neg');
  rect(d, x + 2, yb, 12, 9, a.ropa);
  rect(d, x + 9, yb, 5, 9, a.sombra);
  rect(d, x + 6, yb, 2, 2, piel);
  if (gesto === 'alza') {
    const k = f % 2;
    rect(d, x - 1, yb - 6 - k, 3, 8, 'neg');
    rect(d, x, yb - 5 - k, 2, 7, a.ropa);
    rect(d, x, yb - 7 - k, 2, 2, piel);
  } else if (gesto === 'teclea') {
    const k = (f + fase) % 2;
    rect(d, x - 2, yb + 5 + k, 5, 2, piel);
    rect(d, x + 3, yb + 6 - k, 4, 2, piel);
  } else {
    rect(d, x + 1, yb + 7, 2, 2, piel);
    rect(d, x + 13, yb + 7, 2, 2, piel);
  }
  if (!sentada) {
    rect(d, x + 3, yb + 10, 4, 6 - respira, 'neg');
    rect(d, x + 9, yb + 10, 4, 6 - respira, 'neg');
    rect(d, x + 4, yb + 9, 3, 6 - respira, 'azG');
    rect(d, x + 9, yb + 9, 3, 6 - respira, 'noche');
  }
}

export const LADO_RETRATO = 40;

/** Busto de 40 × 40 puntos para las conversaciones. */
export function retrato(d: Pincel, a: Aspecto, f: number, habla: boolean): void {
  const piel = a.piel ?? 'piel';
  const sombra: Color = piel === 'mar' ? 'marO' : 'tie';
  rect(d, 0, 0, 40, 40, 'azG');
  rect(d, 0, 26, 40, 14, 'noche');
  const b = f % 16 > 8 ? 1 : 0;
  if (a.melena) {
    rect(d, 8, 5 + b, 24, 26, 'neg');
    rect(d, 9, 6 + b, 22, 24, a.pelo);
  }
  // Hombros
  rect(d, 4, 30 + b, 32, 10, 'neg');
  rect(d, 5, 31 + b, 30, 9, a.ropa);
  rect(d, 25, 31 + b, 10, 9, a.sombra);
  rect(d, 16, 26 + b, 8, 7, sombra);
  rect(d, 17, 32 + b, 6, 2, piel);
  // Cabeza
  rect(d, 10, 6 + b, 20, 23, 'neg');
  rect(d, 11, 8 + b, 18, 20, piel);
  rect(d, 24, 12 + b, 5, 16, sombra);
  rect(d, 9, 16 + b, 2, 5, piel);
  rect(d, 29, 16 + b, 2, 5, sombra);
  // Pelo
  rect(d, 10, 5 + b, 20, 6, a.pelo);
  rect(d, 12, 3 + b, 15, 2, a.pelo);
  rect(d, 26, 10 + b, 4, a.melena ? 14 : 5, a.pelo);
  rect(d, 10, 11 + b, a.melena ? 3 : 2, a.melena ? 11 : 4, a.pelo);
  rect(d, 15, 5 + b, 7, 1, 'crema');
  // Cara
  rect(d, 14, 14 + b, 4, 1, a.pelo === 'gC' ? 'g' : 'bur');
  rect(d, 21, 14 + b, 4, 1, a.pelo === 'gC' ? 'g' : 'bur');
  if (f % 22 === 21) {
    rect(d, 14, 18 + b, 4, 1, 'marO');
    rect(d, 21, 18 + b, 4, 1, 'marO');
  } else {
    for (const x of [14, 21]) {
      rect(d, x, 17 + b, 4, 3, 'bl');
      rect(d, x + 1, 17 + b, 2, 3, 'neg');
      rect(d, x + 1, 17 + b, 1, 1, 'gC');
    }
  }
  if (a.gafas) {
    for (const x of [13, 20]) {
      rect(d, x, 16 + b, 6, 1, 'neg');
      rect(d, x, 20 + b, 6, 1, 'neg');
      rect(d, x, 16 + b, 1, 5, 'neg');
      rect(d, x + 5, 16 + b, 1, 5, 'neg');
    }
  }
  rect(d, 19, 20 + b, 2, 2, sombra);
  if (a.barba) {
    rect(d, 11, 22 + b, 18, 6, a.pelo);
    rect(d, 13, 28 + b, 14, 1, a.pelo);
  }
  if (habla && f % 3 !== 0) {
    const alto = f % 3 === 1 ? 3 : 2;
    rect(d, 16, 23 + b, 7, alto, 'bur');
    rect(d, 17, 23 + b, 5, 1, 'bl');
  } else rect(d, 16, 24 + b, 7, 1, a.barba ? 'tie' : 'marO');
}
