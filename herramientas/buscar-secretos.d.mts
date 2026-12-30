export const PATRONES: [string, RegExp][];
export function correoPublico(correo: string): boolean;
export function palabrasPrivadas(): string[];
export function revisarLinea(linea: string, privadas?: string[]): string[];
