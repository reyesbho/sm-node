import { z } from 'zod';
import { Timestamp } from 'firebase-admin/firestore';

/* ---------------------------------------------
   Firestore Timestamp
---------------------------------------------- */
export const firestoreTimestampSchema = z
  .union([
    z.object({
      type: z.literal('firestore/timestamp/1.0'),
      seconds: z.number(),
      nanoseconds: z.number(),
    }),
    z.object({
      seconds: z.number(),
      nanoseconds: z.number(),
    }),
    z.instanceof(Timestamp),
  ])
  .transform((value) => {
    if (value instanceof Timestamp) return value;
    return new Timestamp(value.seconds, value.nanoseconds);
  });

/* ---------------------------------------------
   ProductoPedido
---------------------------------------------- */
export const productoPedidoSchema = z.object({
  id: z.string().min(1),

  cantidad: z.number().int().positive(),

  size: z.object({
    size: z.string(),
    price: z.number().positive(),
  }),

  producto: z.object({
    id: z.string().min(1),
    name: z.string(),
    imagen: z.string().nullable().optional(),
  }),

  caracteristicas: z.string().optional(),
  subtotal: z.number().positive(),
});

/* ---------------------------------------------
   Etapa de cocina (comanda). Es un flujo independiente del estatus del
   pedido: cambiar una no modifica la otra, y así no se rompen filtros ni el resumen.
   Solo se cambia con PUT /pedidos/:id/etapa; POST y PATCH la ignoran para que
   editar un pedido no regrese la etapa que cocina ya avanzó.
---------------------------------------------- */
export const ETAPAS_PEDIDO = ['SIN_EMPEZAR', 'HORNEANDO', 'PREPARACION', 'LISTO'] as const;
export const etapaPedidoSchema = z.enum(ETAPAS_PEDIDO);

/* ---------------------------------------------
   Pedido CREATE (POST)
---------------------------------------------- */
export const pedidoCreateSchema = z.object({
  fechaEntrega: firestoreTimestampSchema,
  lugarEntrega: z.string().optional(),
  cliente: z.string().min(5),

  productos: z.array(productoPedidoSchema).min(1),

  estatus: z.enum(['TODO', 'DONE', 'CANCELED','DELETE']),
  estatusPago: z.enum(['PENDIENTE', 'PAGADO', 'ABONADO']),
  tipoPago: z.enum(['EFECTIVO', 'TRANSFERENCIA']).optional(),
  abonos: z.array(z.object({
    monto: z.number().positive(),
    fecha: firestoreTimestampSchema,
  })).optional(),

  total: z.number().positive(),
  detalles: z.string().optional(),
  clienteLower: z.string().optional(), // lo calcula el servidor a partir de cliente
});

/* ---------------------------------------------
   Pedido UPDATE (PATCH)
---------------------------------------------- */
export const pedidoUpdateSchema = pedidoCreateSchema.partial().extend({
  productos: z.array(productoPedidoSchema).optional(),
});

/* ---------------------------------------------
   Pedido DB (Firestore)
---------------------------------------------- */
export const pedidoDbSchema = pedidoCreateSchema.extend({
  id: z.string().min(1),

  fechaCreacion: firestoreTimestampSchema,
  fechaActualizacion: firestoreTimestampSchema,

  registradoPor: z.string(),
  actualizadoPor: z.string(),

  etapa: etapaPedidoSchema.optional(),
  etapaActualizadaPor: z.string().optional(),
  etapaActualizadaEn: firestoreTimestampSchema.optional(),
});

/* ---------------------------------------------
   Pedido ETAPA (PUT /pedidos/:id/etapa)
---------------------------------------------- */
export const pedidoEtapaSchema = z.object({
  etapa: etapaPedidoSchema,
});

/* ---------------------------------------------
   Types
---------------------------------------------- */
export type PedidoCreateInput = z.infer<typeof pedidoCreateSchema>;
export type PedidoUpdateInput = z.infer<typeof pedidoUpdateSchema>;
export type PedidoDB = z.infer<typeof pedidoDbSchema>;
export type ProductoPedido = z.infer<typeof productoPedidoSchema>;

/* ---------------------------------------------
   Validators
---------------------------------------------- */
export const validatePedidoCreate = (data: unknown) =>
  pedidoCreateSchema.safeParse(data);

export const validatePedidoUpdate = (data: unknown) =>
  pedidoUpdateSchema.safeParse(data);

export const validatePedidoEtapa = (data: unknown) =>
  pedidoEtapaSchema.safeParse(data);



export type EstatusPedido = 'DONE' | 'TODO' | 'CANCELED' | 'DELETE';
export type EstatusPago = 'PENDIENTE' | 'PAGADO' | 'ABONADO';
export type TipoPago = 'EFECTIVO' | 'TRANSFERENCIA';
export type EtapaPedido = z.infer<typeof etapaPedidoSchema>;
