import { userTable, type NeonDbTx, type User, eq } from "@reano/db";
import * as argon2 from "argon2";
import { AuthError } from "./authError.js";

/**
 * Service for handling authentication logic
 */
export class AuthService {
    constructor(private readonly db: NeonDbTx) {}

    /**
     * Sign up a new user
     * @param userId
     * @param password
     */
    async signUp(userId: string, password: string, name: string, email: string, priceRangePreference: string = "medium"): Promise<void> {
        const hashedPassword = await argon2.hash(password);
        await this.db.insert(userTable).values({
            userId,
            password: hashedPassword,
            name,
            email,
            priceRangePreference
        });
    }

    /**
     * Login an existing user
     * @param userId
     * @param password
     * @returns
     */
    async login(userId: string, password: string): Promise<User> {
        const user = await this.db.query.userTable.findFirst({
            where: (userTable, { eq }) => eq(userTable.userId, userId),
        });
        if (!user || !(await argon2.verify(user.password, password))) {
            throw new AuthError("Invalid user ID or password");
        }

        return user;
    }

    async updateProfile(
        userId: string,
        updates: { name?: string; email?: string },
    ): Promise<{ id: string; userId: string; name: string; email: string; priceRangePreference: string }> {
        const updateData: Partial<{ name: string; email: string }> = {};
        if (updates.name) updateData.name = updates.name;
        if (updates.email) updateData.email = updates.email;

        const [updated] = await this.db
            .update(userTable)
            .set(updateData)
            .where(eq(userTable.id, userId))
            .returning();

        if (!updated) throw new AuthError("User not found");

        return {
            id: updated.id,
            userId: updated.userId,
            name: updated.name,
            email: updated.email,
            priceRangePreference: updated.priceRangePreference,
        };
    }

    async updateProfileImage(
        userId: string,
        imagePath: string | null,
    ): Promise<void> {
        const [updated] = await this.db
            .update(userTable)
            .set({ image: imagePath })
            .where(eq(userTable.id, userId))
            .returning();

        if (!updated) throw new AuthError("User not found");
    }

    async updatePassword(
        userId: string,
        oldPassword: string,
        newPassword: string,
    ): Promise<void> {
        const user = await this.db.query.userTable.findFirst({
            where: (t, { eq }) => eq(t.id, userId),
        });

        if (!user) throw new AuthError("User not found");
        if (!(await argon2.verify(user.password, oldPassword))) {
            throw new AuthError("Current password is incorrect");
        }

        const hashedPassword = await argon2.hash(newPassword);
        await this.db
            .update(userTable)
            .set({ password: hashedPassword })
            .where(eq(userTable.id, userId));
    }
}
