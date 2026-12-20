import { z } from "zod";
import { ROLES } from "../auth/session.js";

const password = z.string().min(8, "La contraseña debe tener al menos 8 caracteres").max(128);

/* ---------------------------------------------
   Gestión de usuarios (admin, desde el portal)
---------------------------------------------- */
export const userCreateSchema = z.object({
    email: z.string().trim().toLowerCase().email("El correo no tiene un formato válido"),
    displayName: z.string().trim().min(1).max(80),
    password,
    role: z.enum(ROLES),
});

export const userUpdateSchema = z.object({
    displayName: z.string().trim().min(1).max(80).optional(),
    role: z.enum(ROLES).optional(),
    disabled: z.boolean().optional(),
    password: password.optional(),
}).refine(d => Object.values(d).some(v => v !== undefined), { message: "Nada que actualizar" });

export type UserCreateInput = z.infer<typeof userCreateSchema>;
export type UserUpdateInput = z.infer<typeof userUpdateSchema>;

export const validateUserCreate = (data: unknown) => userCreateSchema.safeParse(data);
export const validateUserUpdate = (data: unknown) => userUpdateSchema.safeParse(data);
