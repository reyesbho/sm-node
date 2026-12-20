import { Router } from "express"
import { UserController } from "../controllers/user.js";

// Sesión. Las cuentas se crean solo desde el portal (/api/users, admin).
export const createUserRouter = () => {
    const userRouter = Router();
    const userController = new UserController();
    userRouter.post('/auth', userController.login);
    userRouter.post('/logout', userController.logout);

    return userRouter;
}
