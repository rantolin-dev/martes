/** Paleta ENDESGA 32, la misma que usa Hexilio. */
export const COLOR = {
  crema: '#ead4aa',
  piel: '#e4a672',
  mar: '#b86f50',
  marO: '#733e39',
  bur: '#3e2731',
  rojoO: '#a22633',
  rojo: '#e43b44',
  nar: '#f77622',
  amb: '#feae34',
  oro: '#fee761',
  verC: '#63c74d',
  ver: '#3e8948',
  verO: '#265c42',
  verN: '#193c3e',
  azO: '#124e89',
  az: '#0099db',
  cel: '#2ce8f5',
  bl: '#ffffff',
  gC: '#c0cbdc',
  g: '#8b9bb4',
  gO: '#5a6988',
  azG: '#3a4466',
  noche: '#262b44',
  neg: '#181425',
  mor: '#68386c',
  vio: '#b55088',
  rosa: '#f6757a',
  mel: '#e8b796',
  tie: '#c28569',
  nj: '#d77643',
} as const;
export type Color = keyof typeof COLOR;
export type Pincel = CanvasRenderingContext2D;

export function rect(d: Pincel, x: number, y: number, w: number, h: number, c: Color): void {
  d.fillStyle = COLOR[c];
  d.fillRect(x, y, w, h);
}

/** Mezcla dos colores con puntos alternos, como se hacía cuando no había más. */
export function trama(
  d: Pincel,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  c: Color,
  paso = 2,
): void {
  d.fillStyle = COLOR[c];
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if ((x + y * (paso === 2 ? 1 : 2)) % paso === 0) d.fillRect(x, y, 1, 1);
    }
  }
}
