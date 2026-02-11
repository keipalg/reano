# Hono Client + TanStack Query (Quick Guide)

References
- Hono client factory: [`createClient`](apps/client/utils/honoClient.ts) — see implementation in [apps/client/utils/honoClient.ts](apps/client/utils/honoClient.ts)
- Typed server routes: [`AppType`](apps/server/src/routes.ts) — [apps/server/src/routes.ts](apps/server/src/routes.ts)
- Example usage in login: [apps/client/app/auth/login.tsx](apps/client/app/auth/login.tsx)
- Example usage in gallery: [apps/client/app/(tabs)/gallery.tsx](apps/client/app/(tabs)/gallery.tsx)

Principles
- Use array keys for QueryKey / MutationKey that mirror the endpoint path and parameters:
  - e.g. `["auth","login"]`, `["ar","screenshot", screenshotId]`, `["furniture","list", { categoryId, color }]`
- Keep keys stable and serializable.

Using the Hono client
- Import the client factory and create an instance (optionally pass auth token):

```ts
// filepath: examples/hono-client-usage.ts
import createClient from "@/utils/honoClient"; // see createClient in apps/client/utils/honoClient.ts

const token = "BearerTokenHere"; // or undefined for unauthenticated calls
const client = createClient(token);
```

useQuery example (GET)
- QueryKey follows endpoint: `["ar","screenshot", screenshotId]`
- Fetcher uses the typed client:

```tsx
// filepath: examples/useQuery-screenshot.tsx
import { useQuery } from "@tanstack/react-query";
import createClient from "@/utils/honoClient";

function useScreenshot(token: string | null, screenshotId: string) {
  return useQuery({
    queryKey: ["ar", "screenshot", screenshotId],
    enabled: !!token && !!screenshotId,
    queryFn: async () => {
      const client = createClient(token ?? "");
      const res = await client.api.ar.screenshot[":screenshotId"].$get({
        param: { screenshotId },
      });
      if (!res.ok) throw new Error("Failed to fetch screenshot");
      return res.json();
    },
  });
}
```

useMutation example (POST)
- MutationKey mirrors the action: `["auth","login"]`
- Use mutation to call `client.api.auth.login.$post` and handle onSuccess

```tsx
// filepath: examples/useMutation-login.tsx
import { useMutation, useQueryClient } from "@tanstack/react-query";
import createClient from "@/utils/honoClient";

function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["auth", "login"],
    mutationFn: async ({ userId, password }: { userId: string; password: string }) => {
      const client = createClient("");
      const res = await client.api.auth.login.$post({
        json: { userId, password },
      });
      if (!res.ok) throw new Error("Login failed");
      return res.json();
    },
    onSuccess: (data) => {
      // invalidate or refetch queries that depend on auth
      queryClient.invalidateQueries({ queryKey: ["user"] });
    },
  });
}
```

Best practices
- Keep fetch logic inside the query/mutation function (not inside component render).
- Use descriptive array keys and include params (IDs) as extra key elements.
- Use `enabled` to avoid running queries when prerequisites missing (e.g., token).
- Invalidate or update queries after mutations with `useQueryClient()` -> `invalidateQueries` / `setQueryData`.

Quick examples of key patterns
- List: `["furniture","list", { categoryId }]`
- Item: `["furniture","item", itemId]`
- Action: `["shopping-list","add"]` or `["auth","login"]`
