import createClient from "openapi-fetch";
import { redirect } from "react-router";
import type { paths } from "./schema";
import { reportServerError } from "@app/analytics.server";

export function cookie(request: Request, name: string): string {
    const value = request.headers
        .get("cookie")
        ?.split(";")
        .map((pair) => pair.trim())
        .find((pair) => pair.startsWith(name + "="))
        ?.slice(name.length + 1);

    try {
        return decodeURIComponent(value ?? "");
    } catch {
        return "";
    }
}

export function apiOrigin() {
    const url = new URL(process.env.API_URL || "http://127.0.0.1:8080");

    if (
        !["http:", "https:"].includes(url.protocol) ||
        url.username ||
        url.password ||
        url.pathname !== "/"
    ) {
        throw new Error("API_URL must be an HTTP origin without credentials or a path.");
    }

    return url.origin;
}

export function appOrigin(request: Request) {
    return new URL(process.env.APP_URL || request.url).origin;
}

export function checkOrigin(request: Request) {
    if (request.headers.get("origin") !== appOrigin(request)) {
        reportServerError(
            new Error(`Origin ${request.headers.get("origin")} is not ${appOrigin(request)}.`),
            request,
        );

        throw new Response(
            "This request did not come from kukijar. Reload the page and try again.",
            { status: 403 },
        );
    }
}

export function timezone(request: Request) {
    const value = cookie(request, "tz") || "UTC";

    try {
        new Intl.DateTimeFormat("en", { timeZone: value });

        return value;
    } catch {
        return "UTC";
    }
}

export function api(request: Request) {
    const token = cookie(request, "kk_at");

    return createClient<paths>({
        baseUrl: apiOrigin(),
        headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            "X-Timezone": timezone(request),
        },
        fetch: async (input) => {
            try {
                return await fetch(input, {
                    redirect: "manual",
                    signal: AbortSignal.any([request.signal, AbortSignal.timeout(15000)]),
                });
            } catch (error) {
                if (request.signal.aborted) {
                    throw error;
                }

                reportServerError(error, request);

                throw new Response("We couldn't reach kukijar. Please try again.", {
                    status: 502,
                });
            }
        },
    });
}

export async function result<T>(
    promise: Promise<{ data?: T; error?: unknown; response: Response }>,
): Promise<T> {
    const { data, error, response } = await promise;

    if (!response.ok) {
        const body = error as
            { error?: { message?: string; code?: string; field?: string } } | undefined;

        throw new ApiError(
            response.status,
            body?.error?.message || "Something went wrong. Please try again.",
            body?.error?.code,
            body?.error?.field,
        );
    }

    return data as T;
}

export class ApiError extends Error {
    constructor(
        public status: number,
        message: string,
        public code?: string,
        public field?: string,
    ) {
        super(message);
    }
}

export function safeNext(value: FormDataEntryValue | string | null, fallback = "/") {
    if (
        typeof value !== "string" ||
        !value.startsWith("/") ||
        /[\\\\\r\n]/.test(value) ||
        value.startsWith("//")
    ) {
        return fallback;
    }

    return value;
}

export async function viewer(request: Request) {
    if (!cookie(request, "kk_at")) {
        return null;
    }

    try {
        return await result(api(request).GET("/api/v1/me"));
    } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
            return null;
        }

        if (error instanceof ApiError && error.code === "onboarding_required") {
            const path = new URL(request.url).pathname;

            if (path === "/onboarding" || path.startsWith("/auth/") || path === "/logout") {
                return null;
            }

            throw redirect(
                "/onboarding?next=" +
                    encodeURIComponent(new URL(request.url).pathname + new URL(request.url).search),
            );
        }

        throw error;
    }
}

export async function requireViewer(request: Request) {
    const me = await viewer(request);

    if (!me) {
        throw redirect(
            "/login?next=" +
                encodeURIComponent(new URL(request.url).pathname + new URL(request.url).search),
        );
    }

    return me;
}
