import { redirect, type LoaderFunctionArgs } from "react-router";
import { api, appOrigin, cookie, result, safeNext } from "@api/http.server";
import { reportServerError } from "@app/analytics.server";

export async function loader({ request }: LoaderFunctionArgs) {
    const url = new URL(request.url);
    const secure = appOrigin(request).startsWith("https:") ? "; Secure" : "";
    const headers = new Headers({ "Cache-Control": "no-store" });

    headers.append(
        "Set-Cookie",
        "kk_auth=; Path=/auth/callback; HttpOnly; SameSite=Lax; Max-Age=0" + secure,
    );

    let flow: { verifier?: unknown; next?: unknown } = {};

    try {
        flow = JSON.parse(cookie(request, "kk_auth") || "{}");
    } catch {
        // A broken cookie is the same as a missing one.
    }

    const code = url.searchParams.get("code");

    if (url.searchParams.get("error") === "cancelled") {
        return redirect("/login?cancelled=1", { headers });
    }

    if (!code || typeof flow.verifier !== "string") {
        return redirect("/login?failed=1", { headers });
    }

    try {
        const { token, expires_at } = await result(
            api(request).POST("/api/v1/auth/token", {
                body: { code, code_verifier: flow.verifier },
            }),
        );

        if (!token || !expires_at) {
            throw new Error("The API answered without a token.");
        }

        const age = Math.floor((Date.parse(expires_at) - Date.now()) / 1000);

        headers.append(
            "Set-Cookie",
            `kk_at=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}` + secure,
        );
    } catch (error) {
        reportServerError(error, request);

        return redirect("/login?failed=1", { headers });
    }

    return redirect(safeNext(typeof flow.next === "string" ? flow.next : null), {
        headers,
    });
}
