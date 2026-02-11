import { sign, verify } from "hono/jwt";

export const ACCESS_TOKEN_EXPIRY_SECONDS = 60 * 60 * 24; // 24 hours

export const signToken = async (id: string, userId: string, name: string) => {
    const payload = {
		id,
        sub: userId,
        name: name,
        exp: Math.floor(Date.now() / 1000 + ACCESS_TOKEN_EXPIRY_SECONDS),
    };
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error("JWT_SECRET is not defined in environment variables");
    }
    return await sign(payload, secret);
};

export const verifyToken = async (token: string) => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error("JWT_SECRET is not defined in environment variables");
    }
    return await verify(token, secret, "HS256");
};
