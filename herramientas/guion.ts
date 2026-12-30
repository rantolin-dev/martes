/** `pnpm guion`: escribe docs/guion.md para leer las conversaciones seguidas, sin abrir los YAML. */
import { writeFileSync } from 'node:fs';
import { validar } from '../src/contenido/validar.ts';
import type { Condicion, Efecto } from '../src/motor/tipos.ts';
import { leerContenido } from './leer-contenido.ts';

const r = validar(leerContenido());
if (!r.ok) throw new Error(r.errores.join('\n'));
const { conversaciones, personas, pistas } = r.contenido;

const hora = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
const signo = (n: number) => (n > 0 ? `+${n}` : `−${Math.abs(n)}`);
const PUBLICO = { direccion: 'dirección', plantilla: 'plantilla', clientes: 'clientes' };
const nombre = (id: string) => personas.find((p) => p.id === id)?.nombre ?? id;
const pista = (id: string) => (pistas.find((p) => p.id === id)?.nombre ?? id).toLowerCase();
const VISTO: Record<string, string> = {
  recaida: 'tras una recaída',
  copia_defectuosa: 'si la copia falla',
};
const ESTADO = {
  recuperado: 'está recuperado',
  aislada: 'la red está aislada',
  en_papel: 'se trabaja en papel',
  copia_sin_probar: 'la copia está sin probar',
};

function siendo(x: Condicion): string {
  if ('no' in x) return 'estado' in x.no ? `no ${ESTADO[x.no.estado]}` : `no: ${siendo(x.no)}`;
  if ('visto' in x) return VISTO[x.visto] ?? x.visto;
  if ('hablado' in x) return `después de «${x.hablado}»`;
  if ('hallada' in x) return `si aparece: ${pista(x.hallada)}`;
  if ('marca' in x) return `según lo que respondiste antes (${x.marca.replaceAll('_', ' ')})`;
  if ('rota' in x) return `si se rompe una promesa a ${PUBLICO[x.rota]}`;
  if ('estado' in x) return ESTADO[x.estado];
  if ('oculto' in x) return 'el problema está contenido';
  if ('causa' in x) return `la causa es: ${x.causa.replaceAll('_', ' ')}`;
  return `confianza de ${PUBLICO[x.confianza.quien]}`;
}
function cambia(x: Efecto): string {
  if ('confianza' in x) return `${PUBLICO[x.confianza.quien]} ${signo(x.confianza.suma)}`;
  if ('cansancio' in x)
    return `cansancio de ${nombre(x.cansancio.quien)} ${signo(x.cansancio.suma)}`;
  if ('informa' in x) return `informa a ${PUBLICO[x.informa]}`;
  if ('marca' in x) return 'se recordará';
  if ('borra_pruebas' in x) return '**borra pruebas**';
  if ('copia_pruebas' in x) return 'guarda las pruebas';
  if ('en_papel' in x) return 'se trabaja en papel';
  if ('perdida' in x) return `**se pierden ${x.perdida.toLocaleString('es-ES')} €**`;
  if ('pista' in x) return `${x.pista.fuente === 'vio' ? 'pista' : 'rumor'}: ${pista(x.pista.id)}`;
  if ('programar' in x) return `${x.programar.en} min después: «${x.programar.conversacion}»`;
  if ('promesa' in x) {
    const { a, que, hora: h, en } = x.promesa;
    return `**promesa** a ${PUBLICO[a]}: ${que} ${h === undefined ? `en ${en} min` : `a las ${hora(h)}`}`;
  }
  return `si ${siendo(x.si)}, ${x.entonces.map(cambia).join(', ')}`;
}

const lineas = [
  '# Guion',
  '',
  '> Generado con `pnpm guion`. Los cambios se hacen en `src/contenido/datos/conversaciones/`.',
  '',
];
for (const { id, nombre: quien, puesto } of personas) {
  lineas.push(`## ${quien}, ${puesto.toLowerCase()}`, '');
  for (const c of conversaciones.filter((x) => x.con === id)) {
    const cuando = [
      c.inicia === 'jugador' ? 'la empiezas tú' : c.solo_enlazada ? 'continúa otra' : '',
      c.cuando.desde ? `desde las ${hora(c.cuando.desde)}` : '',
      c.cuando.hasta ? `hasta las ${hora(c.cuando.hasta)}` : '',
      ...c.cuando.si.map(siendo),
      c.espera
        ? `si no contestas en ${c.espera.minutos} min: ${c.espera.efectos.map(cambia).join(', ')}`
        : '',
    ].filter(Boolean);
    lineas.push(`### ${c.id}`, '', `**${quien}:** ${c.texto}`, '');
    if (cuando.length) lineas.push(`_${cuando.join(' · ')}_`, '');
    lineas.push('| Respuesta | Min | Qué cambia |', '| --- | --- | --- |');
    for (const x of c.respuestas) {
      const efectos = [...x.efectos.map(cambia), ...(x.sigue ? [`sigue «${x.sigue}»`] : [])];
      lineas.push(`| ${x.texto} | ${x.minutos} | ${efectos.join(' · ')} |`);
    }
    lineas.push('');
  }
}
writeFileSync(new URL('../docs/guion.md', import.meta.url), lineas.join('\n'));
