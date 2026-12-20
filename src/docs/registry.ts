import { OpenAPIRegistry, extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';

extendZodWithOpenApi(z);

export const registry = new OpenAPIRegistry();

/* -----------------------------------------------
   Security Scheme
----------------------------------------------- */
registry.registerComponent('securitySchemes', 'cookieAuth', {
  type: 'apiKey',
  in: 'cookie',
  name: 'access_token',
  description: 'Cookie HTTP-only establecida al iniciar sesión',
});

/* -----------------------------------------------
   Schemas compartidos
----------------------------------------------- */
const TimestampSchema = registry.register(
  'Timestamp',
  z.object({
    seconds: z.number().openapi({ example: 1700000000 }),
    nanoseconds: z.number().openapi({ example: 0 }),
  }).openapi({ description: 'Firestore Timestamp' })
);

const SizeSchema = registry.register(
  'Size',
  z.object({
    size: z.enum(['Chica', 'Mediana', 'Grande', 'Familiar', 'Mini', 'Por defecto'])
      .openapi({ example: 'Mediana' }),
    price: z.number().nonnegative().openapi({ example: 250 }),
  })
);

const ProductSchema = registry.register(
  'Product',
  z.object({
    id: z.string().openapi({ example: 'abc123' }),
    name: z.string().openapi({ example: 'Pastel de chocolate' }),
    descripcion: z.string().openapi({ example: 'Delicioso pastel de chocolate negro' }),
    imagen: z.string().nullable().optional()
      .openapi({ example: 'https://bucket.s3.amazonaws.com/images/pastel.jpg' }),
    estatus: z.boolean().openapi({ example: true }),
    sizes: z.array(SizeSchema),
    category: z.string().optional().openapi({ example: 'pasteles' }),
  })
);

const ProductCreateSchema = registry.register(
  'ProductCreate',
  z.object({
    name: z.string().min(3).openapi({ example: 'Pastel de chocolate' }),
    descripcion: z.string().max(200).openapi({ example: 'Delicioso pastel de chocolate negro' }),
    imagen: z.string().nullable().optional().openapi({ example: null }),
    estatus: z.boolean().default(true).openapi({ example: true }),
    sizes: z.array(SizeSchema).min(1),
    category: z.string().max(20).optional().openapi({ example: 'pasteles' }),
  })
);

const CategorySchema = registry.register(
  'Category',
  z.object({
    id: z.string().openapi({ example: 'cat123' }),
    descripcion: z.string().openapi({ example: 'pasteles_frios' }),
  })
);

const ProductoPedidoSchema = registry.register(
  'ProductoPedido',
  z.object({
    id: z.string().openapi({ example: 'item123' }),
    cantidad: z.number().int().positive().openapi({ example: 2 }),
    size: z.object({
      size: z.string().openapi({ example: 'Mediana' }),
      price: z.number().openapi({ example: 250 }),
    }),
    producto: z.object({
      id: z.string().openapi({ example: 'prod123' }),
      name: z.string().openapi({ example: 'Pastel de chocolate' }),
      imagen: z.string().nullable().optional(),
    }),
    caracteristicas: z.string().optional().openapi({ example: 'Sin gluten' }),
    subtotal: z.number().positive().openapi({ example: 500 }),
  })
);

const PedidoSchema = registry.register(
  'Pedido',
  z.object({
    id: z.string().openapi({ example: 'ped123' }),
    fechaEntrega: TimestampSchema,
    fechaCreacion: TimestampSchema,
    fechaActualizacion: TimestampSchema,
    lugarEntrega: z.string().optional().openapi({ example: 'Domicilio del cliente' }),
    cliente: z.string().openapi({ example: 'Juan Pérez' }),
    clienteLower: z.string().openapi({ example: 'juan pérez' }),
    productos: z.array(ProductoPedidoSchema),
    estatus: z.enum(['TODO', 'DONE', 'CANCELED', 'DELETE']).openapi({ example: 'TODO' }),
    estatusPago: z.enum(['PENDIENTE', 'PAGADO', 'ABONADO']).openapi({ example: 'PENDIENTE' }),
    tipoPago: z.enum(['EFECTIVO', 'TRANSFERENCIA']).optional().openapi({ example: 'EFECTIVO' }),
    etapa: z.enum(['SIN_EMPEZAR', 'HORNEANDO', 'PREPARACION', 'LISTO']).optional().openapi({ example: 'HORNEANDO', description: 'Etapa de cocina (comanda); independiente de estatus' }),
    etapaActualizadaPor: z.string().optional().openapi({ example: 'cocina@example.com' }),
    etapaActualizadaEn: TimestampSchema.optional(),
    abonos: z.array(z.object({
      monto: z.number().positive().openapi({ example: 250 }),
      fecha: TimestampSchema,
    })).optional(),
    total: z.number().positive().openapi({ example: 1000 }),
    detalles: z.string().optional(),
    registradoPor: z.string().openapi({ example: 'user@example.com' }),
    actualizadoPor: z.string().openapi({ example: 'user@example.com' }),
  })
);

const PedidoCreateSchema = registry.register(
  'PedidoCreate',
  z.object({
    fechaEntrega: TimestampSchema,
    lugarEntrega: z.string().optional().openapi({ example: 'Domicilio del cliente' }),
    cliente: z.string().min(5).openapi({ example: 'Juan Pérez' }),
    clienteLower: z.string().openapi({ example: 'juan pérez' }),
    productos: z.array(ProductoPedidoSchema).min(1),
    estatus: z.enum(['TODO', 'DONE', 'CANCELED', 'DELETE']).openapi({ example: 'TODO' }),
    estatusPago: z.enum(['PENDIENTE', 'PAGADO', 'ABONADO']).openapi({ example: 'PENDIENTE' }),
    tipoPago: z.enum(['EFECTIVO', 'TRANSFERENCIA']).optional().openapi({ example: 'EFECTIVO' }),
    abonos: z.array(z.object({
      monto: z.number().positive().openapi({ example: 250 }),
      fecha: TimestampSchema,
    })).optional(),
    total: z.number().positive().openapi({ example: 1000 }),
    detalles: z.string().optional().openapi({ example: 'Sin nueces' }),
  })
);

const ResumeSchema = registry.register(
  'Resume',
  z.object({
    pedidosTotales: z.number().openapi({ example: 50 }),
    porHacer: z.number().openapi({ example: 10 }),
    entregados: z.number().openapi({ example: 35 }),
    cancelados: z.number().openapi({ example: 5 }),
    totalDelMes: z.number().openapi({ example: 15000 }),
    totalCancelado: z.number().openapi({ example: 2500 }),
    totalEcho: z.number().openapi({ example: 10000 }),
    totalPorHacer: z.number().openapi({ example: 2500 }),
  })
);

const ErrorSchema = registry.register(
  'Error',
  z.object({
    message: z.string().openapi({ example: 'Unauthorized' }),
  })
);

/* -----------------------------------------------
   Paths - Auth
----------------------------------------------- */
registry.registerPath({
  method: 'post',
  path: '/api/user/auth',
  tags: ['Auth'],
  summary: 'Iniciar sesión con Firebase ID Token',
  description: 'Recibe el idToken de Firebase y crea una sesión de 1 hora: cookie HTTP-only access_token para el web y sessionToken en el cuerpo para clientes que usan Bearer (móvil, MCP). Solo entran cuentas con rol (admin o usuario); la respuesta incluye el rol.',
  request: {
    body: {
      content: {
        'application/json': {
          schema: z.object({
            idToken: z.string().openapi({ example: 'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...' }),
          }),
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Sesión iniciada, cookie access_token establecida',
      content: {
        'application/json': {
          schema: z.object({
            message: z.string().openapi({ example: 'success auth' }),
            sessionToken: z.string().openapi({ description: 'Mismo valor que la cookie; mándalo como Authorization: Bearer' }),
            expiresAt: z.number().openapi({ description: 'Vencimiento en milisegundos desde epoch', example: 1797717600000 }),
            role: z.enum(['admin', 'usuario']).openapi({ example: 'usuario' }),
          }),
        },
      },
    },
    401: {
      description: 'idToken inválido o vencido',
      content: { 'application/json': { schema: ErrorSchema } },
    },
    403: {
      description: 'La cuenta no tiene rol asignado',
      content: { 'application/json': { schema: ErrorSchema } },
    },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/user/logout',
  tags: ['Auth'],
  summary: 'Cerrar sesión',
  description: 'Borra la cookie access_token. No requiere sesión.',
  responses: {
    200: { description: 'Cookie borrada' },
  },
});

/* -----------------------------------------------
   Paths - Usuarios (solo admin, solo desde el portal web)
----------------------------------------------- */
const RolSchema = z.enum(['admin', 'usuario']);
const UsuarioSchema = registry.register(
  'Usuario',
  z.object({
    uid: z.string().openapi({ example: 'aB3dEf' }),
    email: z.string().openapi({ example: 'cocina@example.com' }),
    displayName: z.string().openapi({ example: 'Cocina' }),
    role: RolSchema.nullable().openapi({ description: 'null: cuenta sin rol, no puede entrar' }),
    disabled: z.boolean(),
    createdAt: z.string(),
    lastSignInAt: z.string().nullable(),
  })
);
const soloPortal = 'Requiere rol admin, sesión por cookie y Origin del portal web. Con Bearer (móvil, MCP) responde 403.';

registry.registerPath({
  method: 'get',
  path: '/api/users',
  tags: ['Usuarios'],
  summary: 'Listar usuarios',
  description: soloPortal,
  security: [{ cookieAuth: [] }],
  responses: {
    200: { description: 'Usuarios', content: { 'application/json': { schema: z.array(UsuarioSchema) } } },
    403: { description: 'No es admin o no viene del portal', content: { 'application/json': { schema: ErrorSchema } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/users',
  tags: ['Usuarios'],
  summary: 'Crear usuario',
  description: soloPortal,
  security: [{ cookieAuth: [] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: z.object({
            email: z.string().email().openapi({ example: 'cocina@example.com' }),
            displayName: z.string().openapi({ example: 'Cocina' }),
            password: z.string().min(8).openapi({ example: 'contraseña-inicial' }),
            role: RolSchema,
          }),
        },
      },
    },
  },
  responses: {
    201: { description: 'Usuario creado', content: { 'application/json': { schema: UsuarioSchema } } },
    400: { description: 'Datos inválidos', content: { 'application/json': { schema: ErrorSchema } } },
    403: { description: 'No es admin o no viene del portal', content: { 'application/json': { schema: ErrorSchema } } },
    409: { description: 'Ya existe una cuenta con ese correo', content: { 'application/json': { schema: ErrorSchema } } },
  },
});

registry.registerPath({
  method: 'patch',
  path: '/api/users/{uid}',
  tags: ['Usuarios'],
  summary: 'Actualizar usuario (rol, activo, contraseña, nombre)',
  description: `${soloPortal} Cambiar rol, desactivar o cambiar contraseña cierra las sesiones abiertas del usuario. El admin no puede desactivarse ni quitarse el rol.`,
  security: [{ cookieAuth: [] }],
  request: {
    params: z.object({ uid: z.string() }),
    body: {
      content: {
        'application/json': {
          schema: z.object({
            displayName: z.string().optional(),
            role: RolSchema.optional(),
            disabled: z.boolean().optional(),
            password: z.string().min(8).optional(),
          }),
        },
      },
    },
  },
  responses: {
    200: { description: 'Usuario actualizado', content: { 'application/json': { schema: UsuarioSchema } } },
    400: { description: 'Datos inválidos o el admin intenta quitarse el acceso', content: { 'application/json': { schema: ErrorSchema } } },
    403: { description: 'No es admin o no viene del portal', content: { 'application/json': { schema: ErrorSchema } } },
    404: { description: 'Usuario no encontrado', content: { 'application/json': { schema: ErrorSchema } } },
  },
});

/* -----------------------------------------------
   Paths - Productos
----------------------------------------------- */
registry.registerPath({
  method: 'get',
  path: '/api/productos',
  tags: ['Productos'],
  summary: 'Obtener todos los productos',
  security: [{ cookieAuth: [] }],
  responses: {
    200: {
      description: 'Lista de productos',
      content: { 'application/json': { schema: z.array(ProductSchema) } },
    },
    401: { description: 'No autenticado' },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/productos/{id}',
  tags: ['Productos'],
  summary: 'Obtener producto por ID',
  security: [{ cookieAuth: [] }],
  request: {
    params: z.object({ id: z.string().openapi({ example: 'abc123' }) }),
  },
  responses: {
    200: {
      description: 'Producto encontrado',
      content: { 'application/json': { schema: ProductSchema } },
    },
    404: { description: 'Producto no encontrado' },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/productos',
  tags: ['Productos'],
  summary: 'Crear nuevo producto',
  security: [{ cookieAuth: [] }],
  request: {
    body: {
      content: { 'application/json': { schema: ProductCreateSchema } },
    },
  },
  responses: {
    201: {
      description: 'Producto creado',
      content: { 'application/json': { schema: ProductSchema } },
    },
    400: { description: 'Datos inválidos' },
  },
});

registry.registerPath({
  method: 'patch',
  path: '/api/productos/{id}',
  tags: ['Productos'],
  summary: 'Actualizar producto parcialmente',
  security: [{ cookieAuth: [] }],
  request: {
    params: z.object({ id: z.string().openapi({ example: 'abc123' }) }),
    body: {
      content: { 'application/json': { schema: ProductCreateSchema.partial() } },
    },
  },
  responses: {
    200: {
      description: 'Producto actualizado',
      content: { 'application/json': { schema: ProductSchema } },
    },
    404: { description: 'Producto no encontrado' },
  },
});

registry.registerPath({
  method: 'delete',
  path: '/api/productos/{id}',
  tags: ['Productos'],
  summary: 'Eliminar producto',
  security: [{ cookieAuth: [] }],
  request: {
    params: z.object({ id: z.string().openapi({ example: 'abc123' }) }),
  },
  responses: {
    200: { description: 'Producto eliminado' },
    404: { description: 'Producto no encontrado' },
  },
});

/* -----------------------------------------------
   Paths - Categorías
----------------------------------------------- */
registry.registerPath({
  method: 'get',
  path: '/api/categories',
  tags: ['Categorías'],
  summary: 'Obtener todas las categorías',
  security: [{ cookieAuth: [] }],
  responses: {
    200: {
      description: 'Lista de categorías',
      content: { 'application/json': { schema: z.array(CategorySchema) } },
    },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/categories',
  tags: ['Categorías'],
  summary: 'Crear nueva categoría',
  description: 'La descripción solo acepta letras minúsculas y guion bajo (ej: pasteles_frios).',
  security: [{ cookieAuth: [] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: z.object({
            descripcion: z.string().max(200).openapi({ example: 'pasteles_frios' }),
          }),
        },
      },
    },
  },
  responses: {
    201: {
      description: 'Categoría creada',
      content: { 'application/json': { schema: CategorySchema } },
    },
    400: { description: 'Datos inválidos' },
  },
});

registry.registerPath({
  method: 'delete',
  path: '/api/categories/{id}',
  tags: ['Categorías'],
  summary: 'Eliminar categoría',
  security: [{ cookieAuth: [] }],
  request: {
    params: z.object({ id: z.string().openapi({ example: 'cat123' }) }),
  },
  responses: {
    200: { description: 'Categoría eliminada' },
    404: { description: 'Categoría no encontrada' },
  },
});

/* -----------------------------------------------
   Paths - Pedidos
----------------------------------------------- */
registry.registerPath({
  method: 'get',
  path: '/api/pedidos',
  tags: ['Pedidos'],
  summary: 'Obtener todos los pedidos (paginado)',
  security: [{ cookieAuth: [] }],
  request: {
    query: z.object({
      pageSize: z.string().optional().openapi({ example: '10' }),
      cursorFechaCreacion: z.string().optional()
        .openapi({ example: '2024-01-01T00:00:00.000Z' }),
    }),
  },
  responses: {
    200: {
      description: 'Lista de pedidos',
      content: { 'application/json': { schema: z.array(PedidoSchema) } },
    },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/pedidos/resume',
  tags: ['Pedidos'],
  summary: 'Resumen estadístico de pedidos del mes',
  security: [{ cookieAuth: [] }],
  responses: {
    200: {
      description: 'Resumen de pedidos',
      content: { 'application/json': { schema: ResumeSchema } },
    },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/pedidos/{id}',
  tags: ['Pedidos'],
  summary: 'Obtener pedido por ID',
  security: [{ cookieAuth: [] }],
  request: {
    params: z.object({ id: z.string().openapi({ example: 'ped123' }) }),
  },
  responses: {
    200: {
      description: 'Pedido encontrado',
      content: { 'application/json': { schema: PedidoSchema } },
    },
    404: { description: 'Pedido no encontrado' },
  },
});

registry.registerPath({
  method: 'put',
  path: '/api/pedidos/{id}/etapa',
  tags: ['Pedidos'],
  summary: 'Cambiar la etapa de cocina (comanda)',
  description: 'Idempotente: enviar la misma etapa no cambia nada. No modifica estatus; POST y PATCH ignoran etapa.',
  security: [{ cookieAuth: [] }],
  request: {
    params: z.object({ id: z.string().openapi({ example: 'ped123' }) }),
    body: {
      content: { 'application/json': { schema: z.object({ etapa: z.enum(['SIN_EMPEZAR', 'HORNEANDO', 'PREPARACION', 'LISTO']).openapi({ example: 'HORNEANDO' }) }) } },
    },
  },
  responses: {
    200: {
      description: 'Pedido con la etapa actual',
      content: { 'application/json': { schema: PedidoSchema } },
    },
    400: { description: 'Etapa inválida' },
    404: { description: 'Pedido no encontrado' },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/pedidos',
  tags: ['Pedidos'],
  summary: 'Crear nuevo pedido',
  security: [{ cookieAuth: [] }],
  request: {
    body: {
      content: { 'application/json': { schema: PedidoCreateSchema } },
    },
  },
  responses: {
    201: {
      description: 'Pedido creado',
      content: { 'application/json': { schema: PedidoSchema } },
    },
    400: { description: 'Datos inválidos' },
  },
});

registry.registerPath({
  method: 'patch',
  path: '/api/pedidos/{id}',
  tags: ['Pedidos'],
  summary: 'Actualizar pedido parcialmente',
  security: [{ cookieAuth: [] }],
  request: {
    params: z.object({ id: z.string().openapi({ example: 'ped123' }) }),
    body: {
      content: { 'application/json': { schema: PedidoCreateSchema.partial() } },
    },
  },
  responses: {
    200: {
      description: 'Pedido actualizado',
      content: { 'application/json': { schema: PedidoSchema } },
    },
    404: { description: 'Pedido no encontrado' },
  },
});

/* -----------------------------------------------
   Paths - Archivos
----------------------------------------------- */
registry.registerPath({
  method: 'post',
  path: '/api/files',
  tags: ['Archivos'],
  summary: 'Subir imagen a AWS S3',
  description: 'Recibe una imagen en formato multipart/form-data y la sube al bucket S3. Tamaño máximo: 5MB.',
  security: [{ cookieAuth: [] }],
  request: {
    body: {
      content: {
        'multipart/form-data': {
          schema: z.object({
            file: z.any().openapi({
              type: 'string',
              format: 'binary',
              description: 'Imagen a subir (max 5MB)',
            }),
          }),
        },
      },
    },
  },
  responses: {
    200: {
      description: 'URL pública del archivo subido',
      content: {
        'application/json': {
          schema: z.object({
            url: z.string().url().openapi({
              example: 'https://bucket.s3.amazonaws.com/images/file.jpg',
            }),
          }),
        },
      },
    },
    401: { description: 'No autenticado' },
  },
});
