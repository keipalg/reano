import * as v from "valibot";
import type { MiddlewareHandler } from "hono";

/**
 * Validates route parameters using a Valibot schema
 * Stores validated params in context under 'validatedParams'
 */
export const validateParams = (
    schema: v.ObjectSchema<any, any>,
): MiddlewareHandler => {
    return async (c, next) => {
        const params = c.req.param();
        const result = v.safeParse(schema, params);

        if (!result.success) {
            return c.json(
                {
                    error: "Invalid parameters",
                    issues: result.issues,
                },
                400,
            );
        }

        // Store validated params for handler
        c.set("validatedParams", result.output);
        await next();
    };
};
