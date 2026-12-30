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
  alcanceInicial: number;
  /** Puntos de alcance que gana cada hora mientras no se contiene. */
  empeora: number;
  /** Medidas que la detienen. Sin ninguna, no hay nada que contener. */
  detienen: AccionId[];
  repara: AccionId;
};

export type Contenido = {
  version: number;
  causas: Causa[];
  pistas: Pista[];
  acciones: Accion[];
  personas: { id: PersonaId; nombre: string }[];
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
  | 'cierre'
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
};

export type EntradaPizarra = {
  pista: PistaId;
  /** `perdida`: ya no se puede saber, que no es lo mismo que no haber encontrado nada. */
  estado: 'hallada' | 'descartada' | 'perdida';
  suceso: number;
};

export type Decision =
  | { tipo: 'asignar'; persona: PersonaId; accion: AccionId }
  | { tipo: 'cancelar'; persona: PersonaId }
  | { tipo: 'ayudar'; persona: PersonaId }
  | { tipo: 'fijar_causa'; causa: CausaId }
  | { tipo: 'adelante' }
  | { tipo: 'cerrar' };

export type Motivo = 'ocupada' | 'en_curso' | 'ya_hecho' | 'libre' | 'ya_ayudas' | 'sin_aislar';

export type Opcion = {
  decision: Decision;
  minutos: number;
  disponible: boolean;
  motivo?: Motivo;
};

export type Final = {
  motivo: 'cierre' | 'fin_jornada';
  recuperado: boolean;
  causa: CausaId;
  acertada: boolean;
  coste: { servicio: number; alcance: number; total: number };
};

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
    coste: { servicio: number; alcance: number };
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
  agenda: { minuto: number; suceso: 'camion' }[];
  decisiones: Decision[];
  registro: Suceso[];
  fin?: Final;
};

/** Lo que puede conocer la interfaz mientras se juega. */
export type Vista = Omit<Partida, 'oculto' | 'registro' | 'agenda' | 'decisiones'> & {
  servicio: number;
  registro: Suceso[];
  certeza: Record<CausaId, number>;
};
