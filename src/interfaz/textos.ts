import type {
  Animo,
  CausaId,
  Contenido,
  Hecho,
  Motivo,
  Nivel,
  NotaId,
  Publico,
  Suceso,
} from '../motor/index.ts';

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
  investigar: 'Investigar: averiguar qué pasa',
  contener: 'Contener: que no vaya a más',
  recuperar: 'Recuperar: que vuelva a funcionar',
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
    case 'perdida':
      return `Se pierden ${euros(Number(s.sobre))} en un pago a quien no era.`;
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
      return (
        respuesta && `A ${quien}: «${respuesta.texto.replaceAll('«', '“').replaceAll('»', '”')}»`
      );
    }
    case 'informado':
      return undefined;
  }
}

export const NOTA: Record<NotaId, string> = {
  contencion: 'Contención',
  continuidad: 'Continuidad',
  comunicacion: 'Comunicación',
  pruebas: 'Pruebas',
  personas: 'Personas',
};
export const NIVEL: Record<Nivel, string> = { 0: 'Mal', 1: 'Justo', 2: 'Bien', 3: 'Muy bien' };

export const veces = (n: number, una: string, varias: string) => `${n} ${n === 1 ? una : varias}`;

/** Cada nota se justifica con lo que ocurrió, no con un número. */
export function explicar(h: Hecho, c: Contenido): string {
  switch (h.tipo) {
    case 'contenido':
      return `El problema quedó parado a las ${hora(h.minuto)}.`;
    case 'nunca_contenido':
      return 'Nadie llegó a pararlo.';
    case 'nada_que_contener':
      return 'No había ningún ataque que parar.';
    case 'aislado_de_mas':
      return `La red estuvo aislada ${veces(h.minutos, 'minuto', 'minutos')} sin necesidad.`;
    case 'reabierto':
      return 'Reconectar la red antes de tiempo lo volvió a abrir.';
    case 'alcance':
      return `El daño llegó al ${h.puntos} %.`;
    case 'recuperado':
      return `Los pedidos volvieron a las ${hora(h.minuto)}.`;
    case 'sin_recuperar':
      return 'Los pedidos no volvieron en todo el día.';
    case 'en_papel':
      return `Se trabajó en papel desde las ${hora(h.minuto)}.`;
    case 'promesas':
      return `${veces(h.cumplidas, 'promesa cumplida', 'promesas cumplidas')} y ${veces(h.rotas, 'rota', 'rotas')}.`;
    case 'silencios':
      return `Dirección se quedó sin noticias ${veces(h.veces, 'vez', 'veces')}.`;
    case 'sin_respuesta':
      return `${veces(h.veces, 'persona se cansó', 'personas se cansaron')} de esperarte.`;
    case 'informes':
      return h.veces
        ? `Diste noticias ${veces(h.veces, 'vez', 'veces')}.`
        : 'No diste noticias a nadie.';
    case 'pruebas_copiadas':
      return `Se copiaron a las ${hora(h.minuto)}. Mañana se podrá explicar todo.`;
    case 'pruebas_borradas':
      return `Se borraron a las ${hora(h.minuto)}, al reiniciar.`;
    case 'pruebas_intactas':
      return 'Nadie las borró, pero tampoco se guardó una copia.';
    case 'plantilla':
      return `La plantilla acaba con una confianza de ${h.confianza} sobre 100.`;
    case 'agotada':
      return `${c.personas.find((p) => p.id === h.quien)?.nombre ?? 'Alguien'} acaba sin poder más.`;
  }
}
