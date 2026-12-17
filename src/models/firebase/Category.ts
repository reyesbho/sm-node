import { CollectionReference, Firestore } from "firebase-admin/firestore";
import { Category } from "../../schemas/category.js";

export class CategoryModel {
    private firestoreDb: Firestore;
    private refCollection: CollectionReference;
    private catalog = 'categories';
    constructor({ firestoreDb }: { firestoreDb: Firestore }) {
        this.firestoreDb = firestoreDb;
        this.refCollection = this.firestoreDb.collection(this.catalog);
    }

    async getAll() {
        const categories: Category[] = [];
        const querySnapshot = await this.refCollection.get();
        querySnapshot.forEach(doc => {
            const data = doc.data() as Omit<Category, 'id'>;
            categories.push({ id: doc.id, ...data });
        })
        return categories;
    }

    async getById({ id }: { id: string }): Promise<Category | null> {
        const docSnap = await this.refCollection.doc(id).get();
        if (!docSnap.exists) {
            return null;
        }
        const data = docSnap.data() as Omit<Category, 'id'>;
        return { id: docSnap.id, ...data };
    }

    async create(inputCategory: Partial<Category>): Promise<Category | null> {
        // Sin id, Firestore genera uno (igual que doc() del SDK de cliente)
        const docRef = inputCategory.id ? this.refCollection.doc(inputCategory.id) : this.refCollection.doc();
        await docRef.set(inputCategory);
        return { ...inputCategory} as Category;
    }

    async delete({id}:{id:string}){
        try {
            await this.refCollection.doc(id).delete();
            return true;
        } catch {
            return false;
        }   
    }
}