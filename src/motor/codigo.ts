/**
 * Código de partida: `MARTES-1-4F7K`. El número es la versión del contenido: si cambia, el mismo
 * sufijo daría otro martes, así que se avisa en lugar de cambiarlo sin decirlo.
 */
const LETRAS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // sin I, L, O ni U, que se confunden
const LARGO = 4;
export const TOTAL_CODIGOS = LETRAS.length ** LARGO;

export type LecturaCodigo =
  { ok: true; codigo: string } | { ok: false; motivo: 'formato' | 'otra_version' };

export function codigoDe(numero: number, version: number): string {
  let resto = ((Math.trunc(numero) % TOTAL_CODIGOS) + TOTAL_CODIGOS) % TOTAL_CODIGOS;
  let sufijo = '';
  for (let i = 0; i < LARGO; i++) {
    sufijo = LETRAS.charAt(resto % LETRAS.length) + sufijo;
    resto = Math.floor(resto / LETRAS.length);
  }
  return `MARTES-${version}-${sufijo}`;
}

/** Acepta minúsculas, espacios y las letras que se suelen confundir. */
export function leerCodigo(texto: string, version: number): LecturaCodigo {
  const partes = /^MARTES[-\s]?(\d+)[-\s]([0-9A-Z]{4})$/.exec(texto.trim().toUpperCase());
  if (!partes) return { ok: false, motivo: 'formato' };
  const sufijo = (partes[2] ?? '').replace(/O/g, '0').replace(/[IL]/g, '1');
  if ([...sufijo].some((l) => !LETRAS.includes(l))) return { ok: false, motivo: 'formato' };
  if (Number(partes[1]) !== version) return { ok: false, motivo: 'otra_version' };
  return { ok: true, codigo: `MARTES-${version}-${sufijo}` };
}
