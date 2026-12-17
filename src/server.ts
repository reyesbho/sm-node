import { createApp } from "./app.js";
import { config } from "dotenv";
import { UserModel } from './models/firebase/User.js'
import { ProductModel } from "./models/firebase/Product.js";
import { PedidoModel } from "./models/firebase/Pedido.js";
import { AuthenticationMidlleware } from "./middlewares/authentication.js";
import { cert, initializeApp as initializeAppAdmin } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { CategoryModel } from "./models/firebase/Category.js";
import { S3Client } from '@aws-sdk/client-s3';
import { FileImagesModel } from "./models/aws/FileImages.js";
// Definir cuál archivo usar según NODE_ENV
// Cargar archivo .env según el entorno
const envFile = `.env.${process.env.NODE_ENV || "development"}`;
config({ path: envFile });

//config for s3 client AWS
export const s3 = new S3Client({
  region: process.env.AWSREGION,
  credentials: {
    accessKeyId: process.env.AWSACCESSKEYID!,
    secretAccessKey: process.env.AWSSECRETACCESSKEY!,
  },
});

const firebaseAdmin = initializeAppAdmin({
  credential: cert({
    projectId: process.env.PROJECTID,
    clientEmail: process.env.CLIENTEMAIL,
    privateKey: process.env.PRIVATEKEY?.replace(/\\n/g, '\n'),
  }),
});

// Firestore con la cuenta de servicio: no depende de la API key ni de las reglas de seguridad
const firestoreDb = getFirestore(firebaseAdmin);
export const authAdmin = getAuth(firebaseAdmin);

const productModel = new ProductModel({ firestoreDb });
const pedidoModel = new PedidoModel({ firestoreDb });
const userModel = new UserModel({ firestoreDb});
const categoryModel = new CategoryModel({firestoreDb});
const authenticationModel = new AuthenticationMidlleware();
const fileImagesModel = new FileImagesModel();

const app = createApp({ authenticationModel, productModel, pedidoModel, userModel, categoryModel, fileImagesModel, s3 });

export default app;
