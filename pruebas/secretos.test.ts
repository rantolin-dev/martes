import { describe, expect, it } from 'vitest';
import { revisarLinea } from '../herramientas/buscar-secretos.mjs';

// Los ejemplos se montan por partes para que este archivo no contenga ninguno completo.
const une = (...partes: string[]) => partes.join('');

describe('buscador de secretos', () => {
  it.each([
    ['clave de GitHub', une('ghp', '_', 'a'.repeat(36))],
    ['clave de AWS', une('AKIA', 'ABCDEFGHIJKLMNOP')],
    ['clave privada', une('-----BEGIN ', 'RSA PRIVATE', ' KEY-----')],
    ['contraseña o token asignado', une('api_', 'key = "', 'x1y2z3w4v5', '"')],
    ['ruta de un equipo', une('C:', '\\', 'proyectos', '\\', 'x')],
    ['ruta de un equipo', une('/ho', 'me/persona/x')],
    ['dirección IP privada', une('192.', '168.', '1.10')],
    ['correo', une('persona', '@', 'gmail.com')],
  ])('detecta: %s', (motivo, linea) => {
    expect(revisarLinea(linea)).toContain(motivo);
  });

  it('detecta palabras privadas sin repetirlas en el aviso', () => {
    expect(revisarLinea('Un texto de ACMEsa', ['acmesa'])).toEqual(['palabra privada']);
  });

  it('deja pasar correos sin dueño y código normal', () => {
    expect(revisarLinea('Claude <noreply@anthropic.com>')).toEqual([]);
    expect(revisarLinea('1+alguien@users.noreply.github.com')).toEqual([]);
    expect(revisarLinea("const token = obtenerToken('x');")).toEqual([]);
  });
});
