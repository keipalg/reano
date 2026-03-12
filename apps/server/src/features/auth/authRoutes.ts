import { Hono } from "hono";
import { db } from "../../util/dbClient.js";
import * as v from "valibot";
import { sValidator } from "@hono/standard-validator";
import { AuthService } from "./authService.js";
import { signToken } from "../../util/jwt.js";
import { AuthError } from "./authError.js";
import { refreshTokenTable } from "@reano/db";
import crypto from "node:crypto";
import { createStorage } from "@reano/storage";
import { SIGNED_URL_EXPIRY_SECONDS } from "../../constants/fileConstants.js";

const REFRESH_TOKEN_EXPIRY_DAYS = 30;

async function getImageUrl(imagePath: string | null | undefined): Promise<string | null> {
    if (!imagePath) return null;
    const bucket = process.env.S3_BUCKET;
    const region = process.env.S3_REGION;
    if (!bucket || !region) return null;
    const storage = createStorage(bucket, region);
    return (await storage.getSignedUrl?.(imagePath, { expiresIn: SIGNED_URL_EXPIRY_SECONDS })) ?? null;
}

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

const refreshSchema = v.object({
    refreshToken: v.string(),
});

const generateRefreshToken = () => {
    return crypto.randomBytes(40).toString("hex");
};

const authRoutes = new Hono()
    .post("/signup", sValidator("json", signupSchema), async (c) => {
        const { userId, password, name, email, priceRangePreference } =
            await c.req.valid("json");
        try {
            await db.transaction(async (tx) => {
                const authService = new AuthService(tx);
                await authService.signUp(
                    userId,
                    password,
                    name,
                    email,
                    priceRangePreference,
                );
            });
            return c.json({ message: `Signup attempt for user ${userId}` });
        } catch {
            return c.json({ error: "User creation failed" }, 500);
        }
    })
    .post("/login", sValidator("json", loginSchema), async (c) => {
        const { userId, password } = await c.req.valid("json");
        try {
            const authService = new AuthService(db);
            const user = await authService.login(userId, password);
            if (!user) {
                return c.json({ error: "Invalid credentials" }, 401);
            }

            const token = await signToken(user.id, user.userId, user.userId);

            const refreshToken = generateRefreshToken();
            const refreshTokenHash = crypto
                .createHash("sha256")
                .update(refreshToken)
                .digest("hex");
            const expiresAt = new Date();
            expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_EXPIRY_DAYS);

            await db.insert(refreshTokenTable).values({
                userId: user.id,
                tokenHash: refreshTokenHash,
                expiresAt: expiresAt,
            });

            const userInfo = {
                id: user.id,
                userId: user.userId,
                name: user.name,
                email: user.email,
                priceRangePreference: user.priceRangePreference,
                imageUrl: await getImageUrl(user.image),
            };

            return c.json({
                message: `Login Succeeded for user ${userId}`,
                user: userInfo,
                token: token,
                refreshToken: refreshToken,
            });
        } catch (error: unknown) {
            if (error instanceof AuthError) {
                return c.json({ error: error.message }, 401);
            }
            return c.json({ error: "Login failed" }, 500);
        }
    })
    .post("/refresh", sValidator("json", refreshSchema), async (c) => {
        const { refreshToken } = await c.req.valid("json");

        try {
            // Hash the provided refresh token
            const tokenHash = crypto
                .createHash("sha256")
                .update(refreshToken)
                .digest("hex");

            // Find the refresh token in database
            const storedToken = await db.query.refreshTokenTable.findFirst({
                where: (refreshTokenTable, { eq, and, isNull, gt }) =>
                    and(
                        eq(refreshTokenTable.tokenHash, tokenHash),
                        isNull(refreshTokenTable.revokedAt),
                        gt(refreshTokenTable.expiresAt, new Date()),
                    ),
            });

            if (!storedToken) {
                return c.json(
                    { error: "Invalid or expired refresh token" },
                    401,
                );
            }

            // Get user info
            const user = await db.query.userTable.findFirst({
                where: (userTable, { eq }) =>
                    eq(userTable.id, storedToken.userId),
            });

            if (!user) {
                return c.json({ error: "User not found" }, 401);
            }

            // Generate new access token
            const newToken = await signToken(user.id, user.userId, user.name);

            const userInfo = {
                id: user.id,
                userId: user.userId,
                name: user.name,
                email: user.email,
                priceRangePreference: user.priceRangePreference,
                imageUrl: await getImageUrl(user.image),
            };

            return c.json({
                message: "Token refreshed successfully",
                user: userInfo,
                token: newToken,
            });
        } catch (error: unknown) {
            console.error("Refresh token error:", error);
            return c.json({ error: "Token refresh failed" }, 500);
        }
    });

export default authRoutes;
