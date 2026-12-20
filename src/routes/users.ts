import { Router } from "express";
import { UsersController } from "../controllers/users.js";

// Montado con authenticate + soloAdminDesdePortal (ver app.ts)
export const createUsersRouter = () => {
    const router = Router();
    const controller = new UsersController();
    router.get('/', controller.list);
    router.post('/', controller.create);
    router.patch('/:uid', controller.update);
    return router;
}
