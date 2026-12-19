import { CollectionReference, Firestore, Query, Timestamp } from "firebase-admin/firestore";
import { EstatusPedido, PedidoDB } from "../../schemas/pedido.js";
import { Resume } from "../../types/resume.js";


interface PedidosSearch {
    fechaInicio?: string,
    fechaFin?: string,
    estatus?: EstatusPedido,
    cursorFechaCreacion?: string,
    pageSize?: number,
    cliente?: string
}

export interface PedidosResponse {
    pedidos: PedidoDB[],
    nextCursor: string,
    hasMore: boolean,
    totalDocs: number,
    totalPages: number,
    pageSize: number
}

export class PedidoModel {
    private firestoreDb: Firestore;
    private refCollection: CollectionReference;
    private catalog = 'pedidos';
    constructor({ firestoreDb }: { firestoreDb: Firestore }) {
        this.firestoreDb = firestoreDb;
        this.refCollection = firestoreDb.collection(this.catalog);
    }

    /**busqueda de pedidos por
     * fecha_ini
     * fecha_fin
     * estatus
     * pagina
     * tamañoPagina
     *  **/
    async getAll({
        fechaInicio,
        fechaFin,
        estatus,
        cursorFechaCreacion,
        cliente,
        pageSize = 10
    }: PedidosSearch): Promise<PedidosResponse> {

        // Los filtros se encadenan sobre la colección (SDK de administrador)
        let filtered: Query = this.refCollection;
        const realLimit = pageSize + 1;

        // 🔒 ESTATUS
        if (typeof estatus === "string") {
            filtered = filtered.where("estatus", "==", estatus);
        } else {
            filtered = filtered.where("estatus", "!=", "DELETE");
        }

        // 🔒 FECHA INICIO
        if (typeof fechaInicio === "string") {
            const [day, month, year] = fechaInicio.split("-");
            const date = new Date(+year, +month - 1, +day);
            date.setHours(0, 0, 0, 0);
            filtered = filtered.where("fechaEntrega", ">=", date);
        }

        // 🔒 FECHA FIN
        if (typeof fechaFin === "string") {
            const [day, month, year] = fechaFin.split("-");
            const date = new Date(+year, +month - 1, +day);
            date.setHours(23, 59, 59, 999);
            filtered = filtered.where("fechaEntrega", "<=", date);
        }

        // 🔒 CLIENTE (búsqueda parcial)
        if (typeof cliente === "string" && cliente.trim() !== "") {
            const search = cliente.trim().toLowerCase();
            filtered = filtered.where("clienteLower", ">=", search);
            filtered = filtered.where("clienteLower", "<=", search + "\uf8ff");
        }

        // 🔒 CURSOR
        let cursorSnap = null;

        if (cursorFechaCreacion) {
            const cursorQuery = this.refCollection
                .orderBy("estatus")
                .orderBy("fechaCreacion")
                .where(
                    "fechaCreacion",
                    "==",
                    Timestamp.fromDate(new Date(cursorFechaCreacion))
                )
                .limit(1);

            const snap = await cursorQuery.get();
            cursorSnap = snap.docs[0] ?? null;
        }

        // 🔒 QUERY PRINCIPAL
        let q = filtered.orderBy("estatus").orderBy("fechaCreacion");
        if (cursorSnap) q = q.startAfter(cursorSnap);
        q = q.limit(realLimit);

        // 🚀 EJECUTAR QUERIES EN PARALELO
        const [querySnapshot, countSnapshot] = await Promise.all([
            q.get(),
            filtered.count().get()
        ]);

        // 🔒 RESULTADOS
        const sliceDocs = querySnapshot.docs.slice(0, pageSize);

        const pedidos = sliceDocs.map(doc => ({
            id: doc.id,
            ...(doc.data() as Omit<PedidoDB, "id">)
        }));

        // 🔒 NUEVO CURSOR
        const lastDoc = sliceDocs[sliceDocs.length - 1];
        
        const nextCursor = lastDoc
            ? lastDoc.data().fechaCreacion.toDate().toISOString()
            : null;

        // 🔢 TOTALES
        const totalDocs = countSnapshot.data().count;
        const totalPages = Math.ceil(totalDocs / pageSize);

        return {
            pedidos,
            nextCursor,
            hasMore: querySnapshot.size > pageSize,
            totalDocs,
            totalPages,
            pageSize
        };
    }


    async resume(fechaInicio?: string, fechaFin?: string,): Promise<Resume> {
        let dateInit = new Date();
        let dateEnd = new Date();

        if (typeof fechaInicio === 'string') {
            const [day, month, year] = fechaInicio.split('-');
            dateInit = new Date(+year, +month - 1, +day);
            dateInit.setHours(0, 0, 0, 0);
        } else {
            dateInit.setHours(0, 0, 0, 0);
            dateInit.setDate(1);
        }

        // 🔒 FECHA FIN
        if (typeof fechaFin === 'string') {
            const [day, month, year] = fechaFin.split('-');
            dateEnd = new Date(+year, +month - 1, +day);
            dateEnd.setHours(23, 59, 59, 999);
        } else {
            const now = new Date();
            dateEnd.setHours(23, 59, 59, 999);
            dateEnd.setMonth(now.getMonth() + 1)
            dateEnd.setDate(0);
        }
        const querySnapshot = await this.refCollection
            .where('fechaEntrega', '>=', dateInit)
            .where('fechaEntrega', '<=', dateEnd)
            .get();
        const pedidos = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...(doc.data() as Omit<PedidoDB, 'id'>)
        }));
        const resume: Resume = {
            cancelados: 0,
            pedidosTotales: pedidos.length,
            porHacer: 0,
            entregados: 0,
            totalDelMes: 0,
            totalCancelado: 0,
            totalEcho: 0,
            totalPorHacer: 0
        }

        pedidos.forEach((pedido) => {
            switch (pedido.estatus) {
                case 'TODO':
                    resume.porHacer++;
                    resume.totalDelMes += pedido.total;
                    resume.totalPorHacer += pedido.total;
                    break;
                case 'DONE':
                    resume.entregados++;
                    resume.totalDelMes += pedido.total;
                    resume.totalEcho += pedido.total;
                    break;
                case 'CANCELED':
                    resume.cancelados++;
                    resume.totalCancelado += pedido.total;
                    break;
            }
        })

        return resume;

    }

    async getById({ id }: { id: string }): Promise<PedidoDB | null> {
        const docSnap = await this.refCollection.doc(id).get();
        if (!docSnap.exists) {
            return null;
        }
        const data = docSnap.data() as Omit<PedidoDB, 'id'>;
        return { id: docSnap.id, ...data };
    }


    async create(inputPedido: Partial<PedidoDB>) {
        const pedido = { ...inputPedido };
        const doc = await this.refCollection.add(pedido);
        return { id: doc.id, ...pedido }
    }

    async update(id: string, inputPedido: Partial<PedidoDB>) {
        await this.refCollection.doc(id).update({ ...inputPedido });
        const updatedPedido = await this.getById({ id });
        return updatedPedido;
    }

    async delete({ id }: { id: string }) {
        try {
            await this.refCollection.doc(id).delete();
            return true;
        } catch {
            return false;
        }
    }
}