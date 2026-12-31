export const CAUSAS = ['secuestro', 'correo', 'proveedor', 'despiste', 'cuenta_olvidada'] as const;
export type CausaId = (typeof CAUSAS)[number];

export type Modo = 'con_cafe' | 'sin_cafe';
export type PersonaId = string;
export type PistaId = string;
export type AccionId = string;
export type TipoAccion = 'investigar' | 'contener' | 'recuperar';

/** Qué hace una acción cuando termina. */
export type EfectoAccion =
  | { tipo: 'buscar'; pistas: PistaId[] }
  | { tipo: 'copiar_pruebas' }
  | { tipo: 'medida'; aisla?: boolean }
  | { tipo: 'reconectar' }
  | { tipo: 'reiniciar' }
  | { tipo: 'probar_copia' }
  | { tipo: 'papel' }
  | { tipo: 'reparar'; usaCopia?: boolean };

export type Accion = {
  id: AccionId;
  tipo: TipoAccion;
  nombre: string;
  /** Qué se consigue, contado para quien no es técnico. */
  para: string;
  minutos: number;
  puede: PersonaId[];
  efecto: EfectoAccion;
};

export type Pista = {
  id: PistaId;
  nombre: string;
  /** Desaparece si se reinicia sin haber copiado antes las pruebas. */
  fragil: boolean;
  /** Probabilidad de encontrarla según la causa. */
  segun: Record<CausaId, number>;
};

export type Causa = {
  id: CausaId;
  nombre: string;
  que_es: string;
  alcanceInicial: number;
  /** Puntos de alcance que gana cada hora mientras no se contiene. */
  empeora: number;
  /** Medidas que la detienen. Sin ninguna, no hay nada que contener. */
  detienen: AccionId[];
  repara: AccionId;
  finales: { recuperado: string; sin_recuperar: string };
};

// --- Conversaciones ----------------------------------------------------------------------------

export const PUBLICOS = ['direccion', 'plantilla', 'clientes'] as const;
export type Publico = (typeof PUBLICOS)[number];
export const POSTURAS = ['preguntar', 'tranquilizar', 'claro', 'prometer', 'cortar'] as const;
export type Postura = (typeof POSTURAS)[number];

export type Condicion =
  | { visto: TipoSuceso }
  | { hablado: string }
  | { hallada: PistaId }
  | { marca: string }
  /** Se ha roto una promesa hecha a ese público. */
  | { rota: Publico }
  | { confianza: { quien: Publico; menos_de?: number; mas_de?: number } }
  | { estado: 'recuperado' | 'aislada' | 'en_papel' | 'copia_sin_probar' }
  /** El jugador no puede saberlo: solo sirve para decidir algo que ocurrirá más tarde. */
  | { oculto: 'contenido' }
  /** También oculto: la causa de verdad. */
  | { causa: CausaId }
  | { no: Condicion };

export type Efecto =
  | { confianza: { quien: Publico; suma: number } }
  | { cansancio: { quien: PersonaId; suma: number } }
  | { promesa: { a: Publico; que: 'noticias' | 'recuperado'; hora?: number; en?: number } }
  | { informa: Publico }
  /** `vio` dice la verdad; `supone` deja un rumor que hay que comprobar. */
  | { pista: { id: PistaId; fuente: 'vio' | 'supone' } }
  | { programar: { conversacion: string; en: number } }
  | { borra_pruebas: true }
  | { copia_pruebas: true }
  | { en_papel: true }
  /** Dinero que se pierde de golpe, como un pago a quien no era. */
  | { perdida: number }
  | { marca: string }
  | { si: Condicion; entonces: Efecto[]; si_no?: Efecto[] };

export type Respuesta = {
  texto: string;
  postura: Postura;
  minutos: number;
  efectos: Efecto[];
  sigue?: string;
};

export type Conversacion = {
  id: string;
  con: PersonaId;
  /** Quién empieza. Las del jugador están disponibles siempre que se cumpla `cuando`. */
  inicia: 'ellos' | 'jugador';
  repetible: boolean;
  /** Solo se abre si otra la programa o la enlaza. */
  solo_enlazada: boolean;
  cuando: { desde?: number; hasta?: number; si: Condicion[] };
  texto: string;
  respuestas: Respuesta[];
  /** Si no se le atiende a tiempo, actúa por su cuenta. */
  espera?: { minutos: number; efectos: Efecto[] };
};

export type Persona = {
  id: PersonaId;
  nombre: string;
  puesto: string;
  rol: string;
  tareas: boolean;
};

export type Contenido = {
  version: number;
  causas: Causa[];
  pistas: Pista[];
  acciones: Accion[];
  personas: Persona[];
  conversaciones: Conversacion[];
  ajustes: {
    inicio: number;
    fin: number;
    servicioConFallo: number;
    servicioAislado: number;
    servicioEnPapel: number;
    eurosHora: number;
    eurosPunto: number;
    probCopiaMala: number;
    minutosCopiaMala: number;
    alcancePorRecaida: number;
    ayuda: number;
    cansancio: {
      inicial: number;
      porHora: number;
      descansoPorHora: number;
      limite: number;
      penaliza: number;
    };
    camion: { minuto: number; servicioMinimo: number };
    confianza: {
      inicial: number;
      promesaCumplida: number;
      promesaRota: number;
      /** Sin noticias, dirección se impacienta: a partir de `tras` minutos, `resta` cada `cada`. */
      silencio: { tras: number; cada: number; resta: number };
    };
  };
};

export type Tarea = {
  accion: AccionId;
  desde: number;
  hasta: number;
  suceso: number;
  ayudada: boolean;
};

export type TipoSuceso =
  | 'aviso_inicial'
  | 'tarea_empieza'
  | 'tarea_termina'
  | 'tarea_cancelada'
  | 'ayuda'
  | 'pista_hallada'
  | 'pista_descartada'
  | 'pista_perdida'
  | 'pruebas_copiadas'
  | 'pruebas_borradas'
  | 'red_aislada'
  | 'red_reconectada'
  | 'contenido'
  | 'reabierto'
  | 'alcance_crece'
  | 'copia_probada'
  | 'copia_defectuosa'
  | 'en_papel'
  | 'recuperado'
  | 'recaida'
  | 'sin_efecto'
  | 'causa_fijada'
  | 'camion_cargado'
  | 'camion_vacio'
  | 'quiere_hablar'
  | 'conversacion'
  | 'sin_respuesta'
  | 'rumor'
  | 'promesa'
  | 'promesa_cumplida'
  | 'promesa_rota'
  | 'informado'
  | 'perdida'
  | 'silencio'
  | 'cierre'
  | 'relevo'
  | 'fin_jornada';

export type Suceso = {
  id: number;
  minuto: number;
  tipo: TipoSuceso;
  /** Sucesos anteriores que lo provocaron. Es la materia prima de la caja negra. */
  porque: number[];
  /** Los ocultos solo se enseñan al final. */
  visible: boolean;
  /** Persona, acción, pista… a la que se refiere. */
  sobre?: string;
  quien?: PersonaId;
  /** Qué respuesta se eligió en una conversación. */
  respuesta?: number;
  /** Posición de la decisión que lo produjo. Permite volver a ese momento. */
  decision?: number;
};

export type EntradaPizarra = {
  pista: PistaId;
  /**
   * `perdida`: ya no se puede saber, que no es lo mismo que no haber encontrado nada.
   * `rumor`: alguien lo supone. No cuenta hasta comprobarlo.
   */
  estado: 'hallada' | 'descartada' | 'perdida' | 'rumor';
  suceso: number;
};

export type Decision =
  | { tipo: 'asignar'; persona: PersonaId; accion: AccionId }
  | { tipo: 'cancelar'; persona: PersonaId }
  | { tipo: 'ayudar'; persona: PersonaId }
  | { tipo: 'fijar_causa'; causa: CausaId }
  | { tipo: 'hablar'; conversacion: string; respuesta: number }
  | { tipo: 'adelante' }
  | { tipo: 'cerrar' };

export type Motivo =
  'ocupada' | 'en_curso' | 'ya_hecho' | 'libre' | 'ya_ayudas' | 'sin_aislar' | 'ayudando';

export type Opcion = {
  decision: Decision;
  minutos: number;
  disponible: boolean;
  motivo?: Motivo;
};

export type Final = {
  motivo: 'cierre' | 'relevo' | 'fin_jornada';
  recuperado: boolean;
  causa: CausaId;
  acertada: boolean;
  coste: { servicio: number; alcance: number; otros: number; total: number };
  confianza: Record<Publico, number>;
  promesas: { cumplidas: number; rotas: number };
};

export type Promesa = {
  a: Publico;
  que: 'noticias' | 'recuperado';
  hecha: number;
  vence: number;
  suceso: number;
  cumplida?: boolean;
};

export type Pendiente = { conversacion: string; suceso: number; caduca?: number };

export type Cita =
  | { minuto: number; tipo: 'camion' }
  | { minuto: number; tipo: 'conversacion'; id: string; porque: number }
  | { minuto: number; tipo: 'promesa'; indice: number };

export type Animo = 'mal' | 'regular' | 'bien';

export type EstadoPersona = { cansancio: number; tarea?: Tarea };

export type Partida = {
  version: number;
  codigo: string;
  modo: Modo;
  minuto: number;
  /** Lo que el jugador no puede ver. Nunca sale de `ver` ni de `opciones`. */
  oculto: {
    causa: CausaId;
    pistas: Record<PistaId, boolean>;
    copiaMala: boolean;
    alcance: number;
    contenido: boolean;
    coste: { servicio: number; alcance: number; otros: number };
  };
  recuperado: boolean;
  aislada: boolean;
  enPapel: boolean;
  pruebas: 'intactas' | 'copiadas' | 'borradas';
  copia: 'sin_probar' | 'buena' | 'mala';
  hechas: AccionId[];
  causaFijada?: CausaId;
  equipo: Record<PersonaId, EstadoPersona>;
  ayudando?: PersonaId;
  pizarra: EntradaPizarra[];
  confianza: Record<Publico, number>;
  /** Minuto de la última noticia dada a cada público. */
  informado: Partial<Record<Publico, number>>;
  promesas: Promesa[];
  /** Quién espera respuesta. */
  pendientes: Pendiente[];
  /** Conversaciones que ya se han abierto alguna vez. */
  abiertas: string[];
  marcas: string[];
  agenda: Cita[];
  decisiones: Decision[];
  registro: Suceso[];
  fin?: Final;
};

/** Lo que puede conocer la interfaz mientras se juega. */
export type Vista = Omit<
  Partida,
  'oculto' | 'registro' | 'agenda' | 'decisiones' | 'confianza' | 'marcas' | 'abiertas'
> & {
  servicio: number;
  /** La confianza se nota en los gestos, no en un número. */
  animo: Record<Publico, Animo>;
  registro: Suceso[];
  certeza: Record<CausaId, number>;
};
