import { createHash, randomBytes } from "node:crypto";
import { redirect, type LoaderFunctionArgs } from "react-router";
import { apiOrigin, appOrigin, safeNext } from "../api/http.server";

// The API keeps its own flow cookies; this browser keeps the PKCE verifier until /auth/callback.
export function loader({ request, params }: LoaderFunctionArgs) {
    if (!["github", "google"].includes(params.provider!)) {
        throw new Response("Not found", { status: 404 });
    }

    const verifier = randomBytes(32).toString("base64url");
    const challenge = createHash("sha256").update(verifier).digest("base64url");
    const next = safeNext(new URL(request.url).searchParams.get("next"));
    const secure = appOrigin(request).startsWith("https:") ? "; Secure" : "";

    return redirect(`${apiOrigin()}/auth/${params.provider}?code_challenge=${challenge}`, {
        headers: {
            "Set-Cookie":
                "kk_auth=" +
                encodeURIComponent(JSON.stringify({ verifier, next })) +
                "; Path=/auth/callback; HttpOnly; SameSite=Lax; Max-Age=900" +
                secure,
            "Cache-Control": "no-store",
        },
    });
}
