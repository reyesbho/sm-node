import { CollectionReference, Firestore, Query } from "firebase-admin/firestore";
import { ProductoDB } from "../../schemas/product.js";


export class ProductModel {
    private firestoreDb: Firestore;
    private refCollection: CollectionReference;
    private catalog = 'productos';
    constructor({ firestoreDb }: { firestoreDb: Firestore }) {
        this.firestoreDb = firestoreDb;
        this.refCollection = this.firestoreDb.collection(this.catalog);
    }

    async getAll({ tag, estatus, category }: { tag: string | undefined, estatus: string | undefined, category: string | undefined }): Promise<ProductoDB[]> {

        const products: ProductoDB[] = [];
        let q: Query = this.refCollection;
        if (tag) {
            q = q.where('tag', '==', tag);
        }
        if (estatus !== undefined && estatus !== null) {
            q = q.where('estatus', '==', (estatus ? true : false));
        }
        if (category !== undefined && category !== null) {
            q = q.where('category', '==', category);
        }
        const querySnapshot = await q.get();
        querySnapshot.forEach(doc => {
            const data = doc.data() as Omit<ProductoDB, 'id'>;
            products.push({ id: doc.id, ...data });
        });
        return products;
    }

    async getById({ id }: { id: string }): Promise<ProductoDB | null> {
        const docSnap = await this.refCollection.doc(id).get();
        if (!docSnap.exists) {
            return null;
        }
        const data = docSnap.data() as Omit<ProductoDB, 'id'>;
        return { id: docSnap.id, ...data };
    }

    async create(inputProduct: Partial<ProductoDB>): Promise<ProductoDB | null> {
        const doc = await this.refCollection.add(inputProduct);
        return { id: doc.id, ...inputProduct } as ProductoDB;
    }

    async delete({ id }: { id: string }): Promise<boolean> {
        try {
            await this.refCollection.doc(id).delete();
            return true;
        } catch {
            return false;
        }
    }

    async update(id: string,producto: Partial<ProductoDB>): Promise<ProductoDB | null> {
        await this.refCollection.doc(id).update({ ...producto });
        const updatedProduct = await this.getById({id});
        return updatedProduct;
    }

}