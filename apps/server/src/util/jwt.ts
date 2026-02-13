import { sign } from "hono/jwt";

export const signToken = async (id: string, userId: string, name: string) => {
    const payload = {
		id,
        sub: userId,
        name: name,
        exp: Math.floor(Date.now() / 1000 + 60 * 5), // Token expires in 5 minutes
    };
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error("JWT_SECRET is not defined in environment variables");
    }
    return await sign(payload, secret);
};
