type JwtPayload = {
    sub: string;
    name: string;
    exp: number;
};

export const getUserInfo = (c: any) => {
    const payload = c.get("jwtPayload") as JwtPayload | undefined;
    return payload;
};
