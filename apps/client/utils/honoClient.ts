import { AppType } from "@reano/server/routes";
import { hc } from "hono/client";

const BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;

const createClient = (token: string) => {
    if (!BASE_URL) {
        throw new Error("BASE_URL is not defined");
    }

    const options = token
        ? {
              headers: {
                  Authorization: `Bearer ${token}`,
              },
          }
        : {};

    return hc<AppType>(BASE_URL, options);
};

export default createClient;
