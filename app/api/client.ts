import createClient from "openapi-fetch";
import type { paths } from "./schema";

export class RequestError extends Error {
    constructor(
        public status: number,
        message: string,
        public field?: string,
    ) {
        super(message);
    }
}

// Same-origin requests: the server adds the HttpOnly session token.
export const client = createClient<paths>({
    credentials: "same-origin",
    bodySerializer: (body: unknown) => {
        if (body instanceof FormData) {
            return body;
        }

        return JSON.stringify(body);
    },
});

client.use({
    async onResponse({ response }) {
        if (response.ok) {
            return response;
        }

        const body = await response
            .clone()
            .json()
            .catch(() => null);

        throw new RequestError(
            response.status,
            body?.error?.message ||
                (response.status === 401
                    ? "Your session expired. Sign in again, then retry."
                    : "The request failed. Please try again."),
            body?.error?.field,
        );
    },
});

// For this app's own routes, which are not in the API schema.
export async function fetchJSON<T>(url: string, options?: RequestInit): Promise<T> {
    const response = await fetch(url, options);
    const body = await response.json().catch(() => null);

    if (!response.ok) {
        throw new RequestError(
            response.status,
            body?.error?.message || "The request failed. Please try again.",
            body?.error?.field,
        );
    }

    return body;
}
