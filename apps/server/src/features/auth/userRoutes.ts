import { Hono } from "hono";
import { sValidator } from "@hono/standard-validator";
import * as v from "valibot";
import { db } from "../../util/dbClient.js";
import { AuthService } from "./authService.js";
import { AuthError } from "./authError.js";
import { createStorage } from "@reano/storage";
import {
    ALLOWED_IMAGE_TYPES,
    MAX_IMAGE_SIZE,
    PROFILE_PHOTOS_DIR,
    SIGNED_URL_EXPIRY_SECONDS,
} from "../../constants/fileConstants.js";

const updateProfileSchema = v.object({
    name: v.optional(v.pipe(v.string(), v.minLength(1))),
    email: v.optional(v.pipe(v.string(), v.email())),
});

const uploadPhotoSchema = v.object({
    file: v.pipe(
        v.custom<File>((f) => f instanceof File, "Data must be a file"),
        v.check((f) => f.size <= MAX_IMAGE_SIZE, `File size must be less than ${MAX_IMAGE_SIZE / 1024 / 1024}MB`),
        v.check((f) => ALLOWED_IMAGE_TYPES.includes(f.type), "Invalid file type"),
    ),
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
    })
    .patch("/profile/photo", sValidator("form", uploadPhotoSchema), async (c) => {
        const userId = c.get("jwtPayload").id;
        const { file } = c.req.valid("form");

        try {
            const bucket = process.env.S3_BUCKET;
            const region = process.env.S3_REGION;
            if (!bucket || !region) throw new Error("S3 not configured");

            const ext = file.name.split(".").pop() ?? "jpg";
            const path = `${PROFILE_PHOTOS_DIR}/${userId}/${Date.now()}.${ext}`;
            const buffer = Buffer.from(await file.arrayBuffer());

            const storage = createStorage(bucket, region);
            await storage.upload(path, buffer, { contentType: file.type });

            const authService = new AuthService(db);
            await authService.updateProfileImage(userId, path);

            const imageUrl = await storage.getSignedUrl?.(path, { expiresIn: SIGNED_URL_EXPIRY_SECONDS });
            return c.json({ imagePath: path, imageUrl: imageUrl ?? null });
        } catch (e: any) {
            if (e instanceof AuthError) {
                return c.json({ error: e.message }, 400);
            }
            return c.json({ error: "Photo upload failed" }, 500);
        }
    })
    .delete("/profile/photo", async (c) => {
        const userId = c.get("jwtPayload").id;

        try {
            const authService = new AuthService(db);
            await authService.updateProfileImage(userId, null);
            return c.json({ message: "Profile photo removed" });
        } catch (e: any) {
            if (e instanceof AuthError) {
                return c.json({ error: e.message }, 400);
            }
            return c.json({ error: "Photo removal failed" }, 500);
        }
    });

export default userRoutes;
