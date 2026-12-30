import type { Contenido } from '../motor/tipos.ts';
import generado from './generado.json' with { type: 'json' };

/** Contenido ya validado. Se genera con `pnpm contenido` a partir de `datos/`. */
export const contenido = generado as unknown as Contenido;
