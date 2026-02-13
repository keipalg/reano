import { Hono } from "hono";
import { db } from "../../util/dbClient.js";
import * as v from "valibot";
import { sValidator } from "@hono/standard-validator";
import { AuthService } from "./authService.js";
import { signToken } from "../../util/jwt.js";
import { AuthError } from "./authError.js";

const authRoutes = new Hono();

const loginSchema = v.object({
    userId: v.string(),
    password: v.string(),
});

const signupSchema = v.object({
    userId: v.string(),
    password: v.string(),
    name: v.string(),
    email: v.string(),
    priceRangePreference: v.optional(v.string()),
});

authRoutes.post("/signup", sValidator("json", signupSchema), async (c) => {
    const { userId, password, name, email, priceRangePreference } = await c.req.valid("json");
    try {
        await db.transaction(async (tx) => {
            const authService = new AuthService(tx);
            await authService.signUp(userId, password, name, email, priceRangePreference);
        });
        return c.json({ message: `Signup attempt for user ${userId}` });
    } catch {
        return c.json({ error: "User creation failed" }, 500);
    }
});

authRoutes.post("/login", sValidator("json", loginSchema), async (c) => {
    const { userId, password } = await c.req.valid("json");
    try {
        const authService = new AuthService(db);
        const user = await authService.login(userId, password);
        if (!user) {
            return c.json({ error: "Invalid credentials" }, 401);
        }

        const token = await signToken(user.id, user.userId, user.userId);

        return c.json({
            message: `Login Succeeded for user ${userId}`,
            token: token,
        });
    } catch (error: unknown) {
        if (error instanceof AuthError) {
            return c.json({ error: error.message }, 401);
        }
        return c.json({ error: "Login failed" }, 500);
    }
});

export default authRoutes;
