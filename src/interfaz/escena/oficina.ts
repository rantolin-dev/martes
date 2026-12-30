import type { PersonaId, Vista } from '../../motor/index.ts';
import { ASPECTO, figura, type Aspecto, type Gesto } from './figuras.ts';
import { COLOR, rect, trama, type Color, type Pincel } from './pincel.ts';

export const ANCHO = 384;
export const ALTO = 216;

/** Todo lo que la escena necesita saber. Sale de lo que el jugador ya puede ver. */
export type Escena = {
  minuto: number;
  recuperado: boolean;
  aislada: boolean;
  enPapel: boolean;
  notas: number;
  trabajan: PersonaId[];
  esperan: PersonaId[];
  camion: boolean;
};

export const escenaDe = (vista: Vista, esperan: PersonaId[]): Escena => ({
  minuto: vista.minuto,
  recuperado: vista.recuperado,
  aislada: vista.aislada,
  enPapel: vista.enPapel,
  notas: vista.pizarra.length,
  trabajan: Object.entries(vista.equipo).flatMap(([id, e]) => (e.tarea ? [id] : [])),
  esperan,
  camion: vista.minuto < 14 * 60,
});

/** Dónde está cada cual, para dibujarlo y para saber a quién se toca. */
const SITIO: Record<PersonaId, { x: number; y: number; sentada?: boolean; fase: number }> = {
  nuria: { x: 58, y: 74, fase: 2 },
  inigo: { x: 142, y: 71, sentada: true, fase: 1 },
  lola: { x: 176, y: 74, fase: 0 },
  tomas: { x: 208, y: 74, fase: 4 },
  ramon: { x: 302, y: 71, sentada: true, fase: 5 },
  iker: { x: 70, y: 164, fase: 3 },
  paco: { x: 292, y: 164, fase: 6 },
};

export function quienHay(x: number, y: number): PersonaId | undefined {
  return Object.entries(SITIO).find(
    ([, s]) => x >= s.x - 8 && x <= s.x + 24 && y >= s.y - 24 && y <= s.y + 30,
  )?.[0];
}

type Momento = 'dia' | 'tarde' | 'noche';
const momento = (minuto: number): Momento =>
  minuto < 17 * 60 ? 'dia' : minuto < 18 * 60 + 15 ? 'tarde' : 'noche';
const CIELO: Record<Momento, [Color, Color, Color]> = {
  dia: ['az', 'azO', 'cel'],
  tarde: ['nar', 'mor', 'oro'],
  noche: ['noche', 'neg', 'azG'],
};

/** Lo que no se mueve. Se dibuja una vez por momento del día. */
function fondo(d: Pincel, m: Momento): void {
  const [cielo, arriba, abajo] = CIELO[m];
  rect(d, 0, 0, ANCHO, ALTO, cielo);
  trama(d, 0, 0, ANCHO, 30, arriba);
  trama(d, 0, 60, ANCHO, 150, abajo, 3);
  rect(d, 0, 196, ANCHO, 20, 'gO');
  rect(d, 0, 196, ANCHO, 2, 'g');
  trama(d, 0, 199, ANCHO, ALTO, 'azG', 3);
  rect(d, 8, 20, 368, 178, 'neg');
  rect(d, 8, 16, 368, 5, 'gO');
  rect(d, 8, 16, 368, 1, 'gC');
  const salas: [number, number, number, number, Color, Color][] = [
    [11, 24, 106, 80, 'azG', 'noche'],
    [120, 24, 144, 80, 'crema', 'mel'],
    [267, 24, 106, 80, 'verO', 'verN'],
    [11, 110, 96, 84, 'noche', 'neg'],
    [110, 110, 96, 84, 'mel', 'tie'],
    [209, 110, 164, 84, 'g', 'gO'],
  ];
  for (const [x, y, w, h, c, c2] of salas) {
    rect(d, x, y, w, h, c);
    trama(d, x, y + Math.floor(h / 2), x + w, y + h - 20, c2, 3);
    trama(d, x, y + h - 20, x + w, y + h - 5, c2);
    rect(d, x, y + h - 5, w, 5, 'marO');
    rect(d, x, y + h - 5, w, 1, 'mar');
  }
  // Dirección: ventana y estantería
  rect(d, 20, 34, 34, 22, 'neg');
  rect(d, 21, 35, 32, 20, cielo);
  trama(d, 21, 45, 53, 55, abajo);
  rect(d, 36, 35, 2, 20, 'neg');
  rect(d, 86, 36, 22, 28, 'marO');
  const libros: Color[] = ['rojo', 'oro', 'verC', 'cel', 'crema', 'vio'];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 6; j++) rect(d, 88 + j * 3, 38 + i * 9, 2, 6, libros[(j + i) % 6] ?? 'oro');
  }
  // Oficina abierta: ventanas
  for (const x of [132, 206]) {
    rect(d, x, 32, 44, 20, 'neg');
    rect(d, x + 1, 33, 42, 18, cielo);
    trama(d, x + 1, 42, x + 43, 51, m === 'dia' ? 'bl' : abajo, 3);
    rect(d, x + 21, 33, 2, 18, 'neg');
  }
  // Finanzas: gráfico y archivador
  rect(d, 276, 34, 40, 18, 'neg');
  rect(d, 277, 35, 38, 16, 'bl');
  [4, 7, 5, 10, 13].forEach((h, i) => rect(d, 280 + i * 7, 50 - h, 5, h, i < 4 ? 'verC' : 'rojo'));
  rect(d, 350, 70, 16, 29, 'gO');
  for (let i = 0; i < 3; i++) {
    rect(d, 351, 71 + i * 9, 14, 8, 'g');
    rect(d, 356, 74 + i * 9, 4, 1, 'neg');
  }
  // Pizarra y mesa de reuniones
  rect(d, 122, 122, 72, 38, 'gO');
  rect(d, 124, 124, 68, 34, 'bl');
  rect(d, 128, 176, 60, 3, 'marO');
  rect(d, 134, 179, 3, 10, 'bur');
  rect(d, 179, 179, 3, 10, 'bur');
  rect(d, 150, 172, 4, 4, 'bl');
  // Muelle de carga
  rect(d, 318, 126, 50, 63, 'neg');
  rect(d, 319, 127, 48, 62, cielo);
  rect(d, 319, 182, 48, 7, 'gO');
}

const fondos = new Map<Momento, HTMLCanvasElement>();
function fondoDe(m: Momento): HTMLCanvasElement {
  const hecho = fondos.get(m);
  if (hecho) return hecho;
  const lienzo = document.createElement('canvas');
  lienzo.width = ANCHO;
  lienzo.height = ALTO;
  const d = lienzo.getContext('2d');
  if (d) fondo(d, m);
  fondos.set(m, lienzo);
  return lienzo;
}

type Pantalla = 'bien' | 'mal' | 'apagada';
function mesa(d: Pincel, x: number, y: number, w: number, f: number, pantalla: Pantalla): void {
  rect(d, x, y, w, 3, 'mar');
  rect(d, x, y + 3, w, 1, 'marO');
  rect(d, x + 2, y + 4, 2, 11, 'marO');
  rect(d, x + w - 4, y + 4, 2, 11, 'marO');
  rect(d, x + 3, y - 12, 16, 11, 'neg');
  rect(d, x + 9, y - 1, 4, 1, 'gO');
  if (pantalla === 'apagada') rect(d, x + 4, y - 11, 14, 8, 'noche');
  else if (pantalla === 'mal') {
    rect(d, x + 4, y - 11, 14, 8, 'rojoO');
    if (f % 4 < 3) {
      rect(d, x + 10, y - 10, 2, 4, 'bl');
      rect(d, x + 10, y - 5, 2, 1, 'bl');
    }
  } else {
    rect(d, x + 4, y - 11, 14, 8, 'azO');
    for (let i = 0; i < 3; i++) {
      rect(d, x + 5, y - 10 + i * 2, 5 + ((i * 3 + Math.floor(f / 3)) % 6), 1, 'cel');
    }
  }
}

function cajas(d: Pincel, x: number, y: number, n: number): void {
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n - i; j++) {
      const a = x + j * 13 + i * 6;
      const b = y - 12 * (i + 1);
      rect(d, a, b, 12, 12, 'neg');
      rect(d, a + 1, b + 1, 10, 10, 'nj');
      rect(d, a + 1, b + 7, 10, 4, 'mar');
      rect(d, a + 5, b + 1, 2, 10, 'crema');
    }
  }
}

function aviso(d: Pincel, x: number, y: number, f: number): void {
  const k = f % 6 < 3 ? 0 : 1;
  rect(d, x, y - k, 15, 14, 'neg');
  rect(d, x + 1, y + 1 - k, 13, 12, 'bl');
  rect(d, x + 5, y + 13 - k, 5, 2, 'neg');
  rect(d, x + 6, y + 12 - k, 3, 2, 'bl');
  rect(d, x + 6, y + 3 - k, 3, 5, 'rojo');
  rect(d, x + 6, y + 9 - k, 3, 2, 'rojo');
}

export function dibujar(d: Pincel, e: Escena, f: number): void {
  d.drawImage(fondoDe(momento(e.minuto)), 0, 0);
  const pantalla: Pantalla = e.recuperado ? 'bien' : e.aislada ? 'apagada' : 'mal';
  const gesto = (id: PersonaId, si: Gesto): Gesto =>
    e.esperan.includes(id) ? 'habla' : e.trabajan.includes(id) ? 'teclea' : si;
  const poner = (id: PersonaId, si: Gesto = 'quieto') => {
    const s = SITIO[id];
    const a: Aspecto | undefined = ASPECTO[id];
    if (!s || !a) return;
    figura(d, s.x, s.y, a, f, { gesto: gesto(id, si), sentada: s.sentada ?? false, fase: s.fase });
  };

  if (momento(e.minuto) === 'dia') {
    for (const [cx, cy] of [
      [20, 10],
      [180, 5],
      [300, 12],
    ] as const) {
      const x = ((cx + Math.floor(f / 6)) % (ANCHO + 30)) - 26;
      rect(d, x, cy, 26, 3, 'bl');
      rect(d, x + 5, cy - 3, 14, 3, 'bl');
    }
  }

  poner('nuria');
  mesa(d, 22, 84, 34, f, pantalla);

  // Reloj de pared con la hora de la partida
  rect(d, 184, 33, 14, 14, 'neg');
  rect(d, 185, 34, 12, 12, 'bl');
  const aguja = (vuelta: number, largo: number, c: Color) => {
    for (let r = 0; r <= largo; r++) {
      const g = vuelta * 2 * Math.PI;
      rect(d, 190 + Math.round(Math.sin(g) * r), 39 - Math.round(Math.cos(g) * r), 1, 1, c);
    }
  };
  aguja((e.minuto % 720) / 720, 3, 'neg');
  aguja((e.minuto % 60) / 60, 5, 'rojo');

  poner('inigo', e.recuperado ? 'teclea' : 'quieto');
  mesa(d, 126, 84, 34, f, pantalla);
  poner('lola');
  poner('tomas');
  mesa(d, 226, 84, 34, f, pantalla);
  rect(d, 252, 80, 4, 4, 'bl');

  poner('ramon', e.recuperado ? 'teclea' : 'quieto');
  mesa(d, 286, 84, 34, f, pantalla);
  for (let i = 0; i < 4; i++) rect(d, 323 + (i % 2), 81 - i * 2, 10, 1, i % 2 ? 'bl' : 'gC');

  // Sistemas: armarios con sus luces
  for (const [k, x] of [
    [0, 18],
    [1, 40],
  ] as const) {
    rect(d, x, 124, 20, 65, 'neg');
    rect(d, x + 1, 125, 18, 63, 'azG');
    for (let i = 0; i < 7; i++) {
      rect(d, x + 3, 128 + i * 8, 14, 6, 'neg');
      const mal = !e.recuperado && k === 1 && i >= 2 && i <= 4;
      const luz: Color = mal ? 'rojo' : e.aislada ? 'amb' : (f + i * 3 + k) % 5 ? 'verC' : 'noche';
      if (!(mal && f % 2)) rect(d, x + 5, 130 + i * 8, 2, 2, luz);
      rect(d, x + 9, 130 + i * 8, 6, 1, 'gO');
    }
  }
  if (e.aislada) {
    // El cable, desenchufado y a la vista
    rect(d, 61, 186, 9, 2, 'amb');
    rect(d, 70, 184, 3, 5, 'gC');
  }
  poner('iker');

  // La pizarra se llena con lo que se va sabiendo
  const papeles: Color[] = ['amb', 'rosa', 'cel', 'verC'];
  for (let i = 0; i < Math.min(e.notas, 12); i++) {
    const x = 127 + (i % 6) * 11;
    const y = 127 + Math.floor(i / 6) * 15 + (i % 2) * 3;
    rect(d, x, y, 9, 8, papeles[i % 4] ?? 'amb');
    rect(d, x + 2, y + 2, 5, 1, 'gO');
    rect(d, x + 2, y + 4, 4, 1, 'gO');
  }
  const humo = f % 4 < 2 ? 0 : 1;
  rect(d, 151 + humo, 170, 1, 1, 'bl');
  rect(d, 152 - humo, 168, 1, 1, 'bl');

  // Almacén
  if (e.camion) {
    rect(d, 322, 146, 45, 34, 'bl');
    rect(d, 322, 146, 45, 2, 'gC');
    rect(d, 326, 152, 34, 12, 'nj');
    rect(d, 330, 156, 20, 2, 'bur');
    for (const x of [328, 352]) {
      rect(d, x, 178, 11, 11, 'neg');
      rect(d, x + 3, 181, 5, 5, 'g');
    }
  }
  for (let i = 0; i < 6; i++) rect(d, 318, 122 + i, 50, 1, i % 2 ? 'oro' : 'neg');
  cajas(d, 214, 189, 3);
  mesa(d, 258, 174, 32, f, pantalla);
  if (e.enPapel && !e.recuperado) {
    for (let i = 0; i < 4; i++) rect(d, 279 + (i % 2), 172 - i * 2, 9, 1, i % 2 ? 'gC' : 'bl');
  }
  poner('paco', e.recuperado || e.enPapel ? 'quieto' : 'alza');

  for (const id of e.esperan) {
    const s = SITIO[id];
    if (s) aviso(d, s.x + 1, s.y - 20, f);
  }
  if (momento(e.minuto) === 'noche') {
    d.fillStyle = COLOR.noche;
    d.globalAlpha = 0.28;
    d.fillRect(11, 24, 362, 170);
    d.globalAlpha = 1;
  }
}
