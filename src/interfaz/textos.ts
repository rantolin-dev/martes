import type { Animo, CausaId, Contenido, Motivo, Publico, Suceso } from '../motor/index.ts';

export const CAUSA: Record<CausaId, string> = {
  secuestro: 'Secuestro de archivos',
  correo: 'Correo suplantado',
  proveedor: 'Fallo del proveedor',
  despiste: 'Despiste interno',
  cuenta_olvidada: 'Cuenta olvidada',
};
export const PUBLICO: Record<Publico, string> = {
  direccion: 'Dirección',
  plantilla: 'Plantilla',
  clientes: 'Clientes',
};
export const ANIMO: Record<Animo, string> = { mal: 'mal', regular: 'regular', bien: 'bien' };
export const TIPO = {
  investigar: 'Investigar',
  contener: 'Contener',
  recuperar: 'Recuperar',
} as const;
export const MOTIVO: Record<Motivo, string> = {
  ocupada: 'está con otra cosa',
  en_curso: 'ya hay alguien en ello',
  ya_hecho: 'ya está hecho',
  libre: 'no está haciendo nada',
  ya_ayudas: 'solo puedes ayudar una vez',
  sin_aislar: 'la red está conectada',
  ayudando: 'estás ayudando a alguien',
};

export const hora = (m: number): string =>
  `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
export const euros = (n: number): string =>
  `${n.toLocaleString('es-ES', { useGrouping: 'always' })} €`;

/** Frase de cada suceso. Los que devuelven `undefined` no aportan nada al jugador. */
export function contar(s: Suceso, c: Contenido): string | undefined {
  const quien = c.personas.find((p) => p.id === s.quien)?.nombre ?? '';
  const accion = c.acciones.find((a) => a.id === s.sobre)?.nombre.toLowerCase() ?? '';
  const pista = c.pistas.find((p) => p.id === s.sobre)?.nombre ?? '';
  const minuscula = pista.charAt(0).toLowerCase() + pista.slice(1);
  const publico = PUBLICO[s.sobre as Publico]?.toLowerCase() ?? '';
  switch (s.tipo) {
    case 'aviso_inicial':
      return 'En almacén no se abren los pedidos.';
    case 'tarea_empieza':
      return `${quien} empieza a ${accion}.`;
    case 'tarea_termina':
      return `${quien} termina de ${accion}.`;
    case 'tarea_cancelada':
      return `${quien} deja a medias: ${accion}.`;
    case 'ayuda':
      return `Te pones a ayudar a ${quien}.`;
    case 'pista_hallada':
      return `Pista: ${minuscula}.`;
    case 'pista_descartada':
      return `Descartado: ${minuscula}.`;
    case 'pista_perdida':
      return `Ya no se puede saber si hubo ${minuscula}. Se borró.`;
    case 'rumor':
      return `${quien} supone que hay ${minuscula}. Falta comprobarlo.`;
    case 'pruebas_copiadas':
      return 'Las pruebas están a salvo en una copia.';
    case 'pruebas_borradas':
      return 'Se borraron pruebas al reiniciar.';
    case 'red_aislada':
      return 'La red está aislada. Casi nadie puede trabajar.';
    case 'red_reconectada':
      return 'La red vuelve a estar conectada.';
    case 'contenido':
      return 'El problema quedó contenido.';
    case 'reabierto':
      return 'Al reconectar la red, el ataque volvió a entrar.';
    case 'alcance_crece':
      return `El daño alcanzó el ${s.sobre} %.`;
    case 'copia_probada':
      return s.sobre === 'buena'
        ? 'La copia de seguridad funciona.'
        : 'La copia de anoche no funciona. Habrá que usar una anterior.';
    case 'copia_defectuosa':
      return 'La copia de anoche no abre. Hay que ir a por la anterior: hora y media más.';
    case 'en_papel':
      return 'Se empieza a trabajar en papel.';
    case 'recuperado':
      return 'Los pedidos vuelven a abrirse. Servicio recuperado.';
    case 'recaida':
      return 'Funcionó unos minutos y se volvió a romper.';
    case 'sin_efecto':
      return 'No ha servido. Todo sigue igual.';
    case 'causa_fijada':
      return `Decides que es: ${CAUSA[s.sobre as CausaId].toLowerCase()}.`;
    case 'camion_cargado':
      return 'El camión de las 14:00 sale cargado.';
    case 'camion_vacio':
      return 'El camión de las 14:00 sale vacío.';
    case 'quiere_hablar':
      return `${quien} quiere hablar contigo.`;
    case 'sin_respuesta':
      return `${quien} se cansa de esperar respuesta.`;
    case 'promesa':
      return `Queda una promesa pendiente con ${publico}.`;
    case 'promesa_cumplida':
      return `Cumples lo prometido a ${publico}.`;
    case 'promesa_rota':
      return `No cumples lo prometido a ${publico}.`;
    case 'silencio':
      return 'Dirección lleva demasiado sin noticias.';
    case 'cierre':
      return 'Das el incidente por cerrado.';
    case 'relevo':
      return 'Dirección pone a otra persona al mando.';
    case 'fin_jornada':
      return 'Son las 19:30. Se acaba la jornada.';
    case 'conversacion': {
      const respuesta = c.conversaciones.find((x) => x.id === s.sobre)?.respuestas[
        s.respuesta ?? 0
      ];
      return respuesta && `A ${quien}: «${respuesta.texto.replace(/[«»]/g, '”')}»`;
    }
    case 'informado':
      return undefined;
  }
}
