import { Hono } from "hono";
import { sValidator } from "@hono/standard-validator";
import * as v from "valibot";
import { db } from "../../util/dbClient.js";
import { AuthService } from "./authService.js";
import { AuthError } from "./authError.js";

const updateProfileSchema = v.object({
    name: v.optional(v.pipe(v.string(), v.minLength(1))),
    email: v.optional(v.pipe(v.string(), v.email())),
});

const updatePasswordSchema = v.object({
    oldPassword: v.pipe(v.string(), v.minLength(1)),
    newPassword: v.pipe(v.string(), v.minLength(8)),
});

const userRoutes = new Hono()
    .patch("/profile", sValidator("json", updateProfileSchema), async (c) => {
        const userId = c.get("jwtPayload").id;
        const body = c.req.valid("json");

        try {
            const authService = new AuthService(db);
            const user = await authService.updateProfile(userId, body);
            return c.json({ user });
        } catch (e: any) {
            if (e instanceof AuthError) {
                return c.json({ error: e.message }, 400);
            }
            return c.json({ error: "Update failed" }, 500);
        }
    })
    .patch("/password", sValidator("json", updatePasswordSchema), async (c) => {
        const userId = c.get("jwtPayload").id;
        const { oldPassword, newPassword } = c.req.valid("json");

        try {
            const authService = new AuthService(db);
            await authService.updatePassword(userId, oldPassword, newPassword);
            return c.json({ message: "Password updated successfully" });
        } catch (e: any) {
            if (e instanceof AuthError) {
                return c.json({ error: e.message }, 400);
            }
            return c.json({ error: "Password update failed" }, 500);
        }
    });

export default userRoutes;
