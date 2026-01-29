import { userTable, type NeonDbTx, type User } from '@reano/db';
import * as argon2 from 'argon2';

export class AuthService {
    constructor(private readonly db: NeonDbTx) {}

    async signUp(userId: string, password: string): Promise<void> {
        const hashedPassword = await argon2.hash(password);
        await this.db.insert(userTable).values({
            userId,
            password: hashedPassword
        });
    }

    async login(userId: string, password: string): Promise<User> {
        const user = await this.db.query.userTable.findFirst({
            where: (userTable, { eq }) => eq(userTable.userId, userId)
        });
        if (!user || !(await argon2.verify(user.password, password))) {
            throw new Error('AUTH_FAILED');
        }

        return user;
    }
}
