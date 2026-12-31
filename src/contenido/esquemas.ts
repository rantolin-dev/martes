import { z } from 'zod';
import { CAUSAS, POSTURAS, PUBLICOS, type Condicion, type Efecto } from '../motor/tipos.ts';

/** Lo que cabe en un bocadillo. */
export const LARGO_BOCADILLO = 180;

const id = z
  .string()
  .regex(/^[a-z][a-z0-9_.]*$/, 'usa minúsculas, números, puntos y guiones bajos');
const texto = z.string().trim().min(1, 'falta el texto');
const bocadillo = texto.max(
  LARGO_BOCADILLO,
  `no cabe en un bocadillo (${LARGO_BOCADILLO} caracteres)`,
);
const probabilidad = z.number().min(0).max(1);
const minutos = z.number().int().min(1);
/** «14:00» se guarda como minutos desde medianoche. */
const hora = z
  .string()
  .regex(/^([01]?\d|2[0-3]):[0-5]\d$/, 'la hora debe ser como «14:00»')
  .transform((h) => {
    const [horas = 0, min = 0] = h.split(':').map(Number);
    return horas * 60 + min;
  });
const publico = z.enum(PUBLICOS);
const porCausa = z.strictObject(
  Object.fromEntries(CAUSAS.map((c) => [c, probabilidad])) as Record<
    (typeof CAUSAS)[number],
    typeof probabilidad
  >,
);

const SUCESOS_VISIBLES = [
  'pista_hallada',
  'pista_perdida',
  'red_aislada',
  'red_reconectada',
  'copia_probada',
  'copia_defectuosa',
  'en_papel',
  'recuperado',
  'recaida',
  'sin_efecto',
  'camion_cargado',
  'camion_vacio',
  'causa_fijada',
] as const;

export const condicion: z.ZodType<Condicion> = z.lazy(() =>
  z.union([
    z.strictObject({ visto: z.enum(SUCESOS_VISIBLES) }),
    z.strictObject({ hablado: id }),
    z.strictObject({ hallada: id }),
    z.strictObject({ marca: id }),
    z.strictObject({ rota: publico }),
    z.strictObject({
      confianza: z.strictObject({
        quien: publico,
        menos_de: z.number().optional(),
        mas_de: z.number().optional(),
      }),
    }),
    z.strictObject({ estado: z.enum(['recuperado', 'aislada', 'en_papel', 'copia_sin_probar']) }),
    z.strictObject({ oculto: z.literal('contenido') }),
    z.strictObject({ causa: z.enum(CAUSAS) }),
    z.strictObject({ no: condicion }),
  ]),
) as z.ZodType<Condicion>;

export const efecto: z.ZodType<Efecto> = z.lazy(() =>
  z.union([
    z.strictObject({ confianza: z.strictObject({ quien: publico, suma: z.number().int() }) }),
    z.strictObject({ cansancio: z.strictObject({ quien: id, suma: z.number().int() }) }),
    z.strictObject({
      promesa: z
        .strictObject({
          a: publico,
          que: z.enum(['noticias', 'recuperado']),
          hora: hora.optional(),
          en: minutos.optional(),
        })
        .refine(
          (p) => (p.hora === undefined) !== (p.en === undefined),
          'indica `hora` o `en`, no ambas',
        ),
    }),
    z.strictObject({ informa: publico }),
    z.strictObject({ pista: z.strictObject({ id, fuente: z.enum(['vio', 'supone']) }) }),
    z.strictObject({ programar: z.strictObject({ conversacion: id, en: minutos }) }),
    z.strictObject({ borra_pruebas: z.literal(true) }),
    z.strictObject({ copia_pruebas: z.literal(true) }),
    z.strictObject({ en_papel: z.literal(true) }),
    z.strictObject({ perdida: z.number().int().min(1) }),
    z.strictObject({ marca: id }),
    z.strictObject({
      si: condicion,
      entonces: z.array(efecto).min(1),
      si_no: z.array(efecto).optional(),
    }),
  ]),
) as z.ZodType<Efecto>;

const conversacion = z.strictObject({
  id,
  con: id,
  inicia: z.enum(['ellos', 'jugador']).default('ellos'),
  repetible: z.boolean().default(false),
  solo_enlazada: z.boolean().default(false),
  cuando: z
    .strictObject({
      desde: hora.optional(),
      hasta: hora.optional(),
      si: z.array(condicion).default([]),
    })
    .default({ si: [] }),
  texto: bocadillo,
  respuestas: z
    .array(
      z.strictObject({
        texto: bocadillo,
        postura: z.enum(POSTURAS),
        minutos,
        efectos: z.array(efecto).default([]),
        sigue: id.optional(),
      }),
    )
    .min(2, 'hacen falta al menos dos respuestas')
    .max(4, 'caben como mucho cuatro respuestas'),
  espera: z.strictObject({ minutos, efectos: z.array(efecto).default([]) }).optional(),
});

const accion = z.strictObject({
  id,
  tipo: z.enum(['investigar', 'contener', 'recuperar']),
  nombre: texto,
  para: texto,
  minutos,
  puede: z.array(id).min(1),
  efecto: z.discriminatedUnion('tipo', [
    z.strictObject({ tipo: z.literal('buscar'), pistas: z.array(id).min(1) }),
    z.strictObject({ tipo: z.literal('copiar_pruebas') }),
    z.strictObject({ tipo: z.literal('medida'), aisla: z.boolean().optional() }),
    z.strictObject({ tipo: z.literal('reconectar') }),
    z.strictObject({ tipo: z.literal('reiniciar') }),
    z.strictObject({ tipo: z.literal('probar_copia') }),
    z.strictObject({ tipo: z.literal('papel') }),
    z.strictObject({ tipo: z.literal('reparar'), usaCopia: z.boolean().optional() }),
  ]),
});

const n = z.number().min(0);
/** Cada clave es un archivo de `datos/`. */
export const ESQUEMAS = {
  causas: z
    .array(
      z.strictObject({
        id: z.enum(CAUSAS),
        nombre: texto,
        que_es: texto,
        alcanceInicial: n.max(100),
        empeora: n,
        detienen: z.array(id),
        repara: id,
        /** Lo que se cuenta al terminar, según cómo haya acabado. */
        finales: z.strictObject({ recuperado: texto, sin_recuperar: texto }),
      }),
    )
    .min(2),
  pistas: z
    .array(z.strictObject({ id, nombre: texto, fragil: z.boolean(), segun: porCausa }))
    .min(1),
  acciones: z.array(accion).min(1),
  personas: z
    .array(z.strictObject({ id, nombre: texto, puesto: texto, rol: texto, tareas: z.boolean() }))
    .min(1),
  ajustes: z.strictObject({
    version: z.number().int().min(1),
    inicio: hora,
    fin: hora,
    servicioConFallo: n.max(100),
    servicioAislado: n.max(100),
    servicioEnPapel: n.max(100),
    eurosHora: n,
    eurosPunto: n,
    probCopiaMala: probabilidad,
    minutosCopiaMala: minutos,
    alcancePorRecaida: n,
    ayuda: probabilidad,
    cansancio: z.strictObject({
      inicial: n,
      porHora: n,
      descansoPorHora: n,
      limite: n,
      penaliza: n,
    }),
    camion: z.strictObject({ minuto: hora, servicioMinimo: n.max(100) }),
    confianza: z.strictObject({
      inicial: n.max(100),
      promesaCumplida: z.number(),
      promesaRota: z.number(),
      silencio: z.strictObject({ tras: minutos, cada: minutos, resta: n }),
    }),
  }),
  conversaciones: z.array(conversacion),
};
export type NombreArchivo = keyof typeof ESQUEMAS;
