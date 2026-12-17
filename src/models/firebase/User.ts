import { CollectionReference, Firestore } from "firebase-admin/firestore";

export class UserModel {
  private firestoreDb: Firestore;
  private refCollection: CollectionReference;
  constructor({ firestoreDb }: { firestoreDb: Firestore }) {
    this.firestoreDb = firestoreDb;
    this.refCollection = this.firestoreDb.collection('usuarios');
  }

  async create(): Promise<void> {
  }

}
