import { userTable, type NeonDbTx, type User } from "@reano/db";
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
}
