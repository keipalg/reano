import { create } from "zustand";
import { jwtDecode } from "jwt-decode";
import secureStoreClient from "../utils/secureStoreClient";
import createClient from "../utils/honoClient";

const AUTH_TOKEN_KEY = "auth_token";
const AUTH_REFRESH_TOKEN_KEY = "auth_refresh_token";
const AUTH_USER_KEY = "auth_user";

type UserInfo = {
    id: string;
    userId: string;
    name: string;
    email: string;
    priceRangePreference: string;
    imageUrl?: string | null;
} | null;

interface JwtPayload {
    id: string;
    sub: string;
    name: string;
    exp: number;
}

interface AuthState {
    isLoggedIn: boolean;
    token: string | null;
    refreshToken: string | null;
    user: UserInfo;
    isLoading: boolean;

    setAuth: (token: string | null, refreshToken?: string | null, user?: UserInfo) => Promise<void>;
    loadAuth: () => Promise<void>;
    logout: () => Promise<void>;
    updateUser: (fields: Partial<Pick<NonNullable<UserInfo>, "name" | "email" | "imageUrl">>) => Promise<void>;
}

const isTokenExpired = (token: string): boolean => {
    try {
        const decoded = jwtDecode<JwtPayload>(token);
        const currentTime = Math.floor(Date.now() / 1000);
        return decoded.exp < currentTime;
    } catch {
        return true;
    }
};

const refreshAccessToken = async (refreshToken: string): Promise<{ token: string; user: NonNullable<UserInfo> } | null> => {
    try {
        const client = createClient("");
        const res = await client.api.auth.refresh.$post({
            json: { refreshToken },
        });

        if (!res.ok) {
            return null;
        }

        const data = await res.json();
        return {
            token: data.token,
            user: data.user,
        };
    } catch (error) {
        console.error("Token refresh failed:", error);
        return null;
    }
};

export const useAuthStore = create<AuthState>((set, get) => ({
    isLoggedIn: false,
    token: null,
    refreshToken: null,
    user: null,
    isLoading: true,

    setAuth: async (token, refreshToken, user) => {
        if (token) {
            await secureStoreClient.save(AUTH_TOKEN_KEY, token);
            if (refreshToken) {
                await secureStoreClient.save(AUTH_REFRESH_TOKEN_KEY, refreshToken);
            }
            if (user) {
                await secureStoreClient.save(
                    AUTH_USER_KEY,
                    JSON.stringify(user),
                );
            }
            set({ token, refreshToken: refreshToken ?? null, user: user ?? null, isLoggedIn: true, isLoading: false });
        } else {
            await secureStoreClient.delete(AUTH_TOKEN_KEY);
            await secureStoreClient.delete(AUTH_REFRESH_TOKEN_KEY);
            await secureStoreClient.delete(AUTH_USER_KEY);
            set({ token: null, refreshToken: null, user: null, isLoggedIn: false, isLoading: false });
        }
    },

    loadAuth: async () => {
        set({ isLoading: true });
        
        const token = await secureStoreClient.getValueFor(AUTH_TOKEN_KEY);
        const refreshToken = await secureStoreClient.getValueFor(AUTH_REFRESH_TOKEN_KEY);
        const userStr = await secureStoreClient.getValueFor(AUTH_USER_KEY);
        const user = userStr ? JSON.parse(userStr) : null;

        if (!token) {
            set({ token: null, refreshToken: null, user: null, isLoggedIn: false, isLoading: false });
            return;
        }

        // Check if token is expired
        if (isTokenExpired(token)) {
            // Token expired, try to refresh
            if (refreshToken) {
                const refreshResult = await refreshAccessToken(refreshToken);
                if (refreshResult) {
                    // Update stored token
                    await secureStoreClient.save(AUTH_TOKEN_KEY, refreshResult.token);
                    await secureStoreClient.save(AUTH_USER_KEY, JSON.stringify(refreshResult.user));
                    set({ 
                        token: refreshResult.token, 
                        refreshToken, 
                        user: refreshResult.user, 
                        isLoggedIn: true,
                        isLoading: false 
                    });
                    return;
                }
            }
            
            // Refresh failed or no refresh token, clear auth state
            await secureStoreClient.delete(AUTH_TOKEN_KEY);
            await secureStoreClient.delete(AUTH_REFRESH_TOKEN_KEY);
            await secureStoreClient.delete(AUTH_USER_KEY);
            set({ token: null, refreshToken: null, user: null, isLoggedIn: false, isLoading: false });
            return;
        }

        // Token is valid, restore session
        set({ token, refreshToken, user, isLoggedIn: true, isLoading: false });
    },

    logout: async () => {
        await secureStoreClient.delete(AUTH_TOKEN_KEY);
        await secureStoreClient.delete(AUTH_REFRESH_TOKEN_KEY);
        await secureStoreClient.delete(AUTH_USER_KEY);
        set({ token: null, refreshToken: null, user: null, isLoggedIn: false, isLoading: false });
    },

    updateUser: async (fields) => {
        const user = get().user;
        if (!user) return;
        const updatedUser = { ...user, ...fields };
        await secureStoreClient.save(AUTH_USER_KEY, JSON.stringify(updatedUser));
        set({ user: updatedUser });
    },
}));
