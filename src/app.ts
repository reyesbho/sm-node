import express from 'express';
import { Timestamp } from 'firebase-admin/firestore';
import cookieParser from 'cookie-parser';
import { apiReference } from '@scalar/express-api-reference';
import { generateOpenApiDocument } from './docs/openapi.js';
import { corsMiddleware } from './middlewares/cors.js';
import { AuthenticationMidlleware } from './middlewares/authentication.js';
import { ProductModel } from './models/firebase/Product.js';
import { PedidoModel } from './models/firebase/Pedido.js';
import { createUserRouter } from './routes/user.js';
import { createUsersRouter } from './routes/users.js';
import { createProductRouter } from './routes/product.js';
import { createPedidoRouter } from './routes/pedido.js';
import { createSeedRouter } from './routes/seed.js';
import { createCategoryRouter } from './routes/category.js';
import { CategoryModel } from './models/firebase/Category.js';
import { FileImagesModel } from './models/aws/FileImages.js';
import { S3Client } from '@aws-sdk/client-s3';
import { createFileImageRouter } from './routes/fileImage.js';

// Load products from a JSON file
//let products = JSON.parse(fs.readFileSync('./products.json', 'utf-8') || '[]');
interface CreateApp {
    authenticationModel:AuthenticationMidlleware, 
    productModel:ProductModel, 
    pedidoModel:PedidoModel, 
    categoryModel: CategoryModel,
    fileImagesModel: FileImagesModel,
    s3: S3Client
  }
export function createApp({authenticationModel, productModel, pedidoModel, categoryModel, s3, fileImagesModel}:CreateApp) {
  const app = express();
  app.disable('x-powered-by'); // Disable 'X-Powered-By' header for security
  // El Timestamp del SDK de administrador se serializaría como {_seconds, _nanoseconds};
  // los clientes esperan {seconds, nanoseconds}, como lo hacía el SDK de cliente
  app.set('json replacer', (_key: string, value: unknown) =>
    value instanceof Timestamp ? { seconds: value.seconds, nanoseconds: value.nanoseconds } : value);
  const port = process.env.PORT ?? 3000;

  app.use(corsMiddleware()); // Use custom CORS middleware
  app.use(express.json()); // Middleware to parse JSON bodies
  app.use(cookieParser());
  app.use(express.json({ limit: '6mb' })); // Increase JSON body size limit

  app.get('/', (_req, res) => {
    res.send('Hello World!');
  });

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // API Docs
  app.get('/api/docs/openapi.json', (_req, res) => {
    res.json(generateOpenApiDocument());
  });

  app.use('/api/docs', apiReference({
    url: '/api/docs/openapi.json',
    theme: 'purple',
  }));

  //user
  app.use('/api/user', createUserRouter());

  // Gestión de usuarios: solo admin y solo desde el portal web
  app.use('/api/users', authenticationModel.authenticate, authenticationModel.soloAdminDesdePortal, createUsersRouter());

  // Seed: solo fuera de producción y con sesión válida (inserta datos de prueba)
  if (process.env.NODE_ENV !== 'production') {
    app.use('/api/seed', authenticationModel.authenticate, createSeedRouter(pedidoModel, productModel, categoryModel));
  }

  // roter for product
  app.use('/api/productos',authenticationModel.authenticate, createProductRouter({productModel}));

  //router fro pedidos
  app.use('/api/pedidos', authenticationModel.authenticate, createPedidoRouter({pedidoModel}))

  //router category
  app.use('/api/categories', authenticationModel.authenticate, createCategoryRouter({categoryModel}))

  //royter files
  app.use('/api/files', authenticationModel.authenticate, createFileImageRouter(fileImagesModel, s3))

  app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
  });

  return app;
}

