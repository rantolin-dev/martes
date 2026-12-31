import type { Motor } from '../motor/index.ts';
import type { Decision, Modo, Partida } from '../motor/index.ts';

/**
 * La partida se guarda como código y decisiones, no como estado: al volver, se repite. Así no hay
 * que migrar nada y un guardado estropeado no puede dejar el juego en un estado imposible.
 */
const CLAVE = 'martes:partida';
type Guardada = { codigo: string; modo: Modo; decisiones: Decision[] };

export function guardar({ codigo, modo, decisiones }: Partida): void {
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ codigo, modo, decisiones } satisfies Guardada));
  } catch {
    // Sin almacenamiento se juega igual; solo se pierde al cerrar.
  }
}

const CLAVE_PISTAS = 'martes:pistas';
/** Se recuerda si quiere pistas. Sin nada guardado, sí: es la primera vez. */
export function quierePistas(): boolean {
  try {
    return localStorage.getItem(CLAVE_PISTAS) !== 'no';
  } catch {
    return true;
  }
}
export function recordarPistas(si: boolean): void {
  try {
    localStorage.setItem(CLAVE_PISTAS, si ? 'si' : 'no');
  } catch {
    // Solo se pierde la preferencia.
  }
}

export function borrar(): void {
  try {
    localStorage.removeItem(CLAVE);
  } catch {
    // Nada que borrar.
  }
}

export function recuperar(motor: Motor): Partida | undefined {
  try {
    const texto = localStorage.getItem(CLAVE);
    if (!texto) return undefined;
    const { codigo, modo, decisiones } = JSON.parse(texto) as Guardada;
    return motor.repetir(codigo, modo, decisiones);
  } catch {
    borrar();
    return undefined;
  }
}
