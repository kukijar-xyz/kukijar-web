import { apiOrigin, checkOrigin, cookie, timezone } from "./http.server";
import { reportServerError } from "@app/analytics.server";

// Pass every request through to the API with the session token.
export async function proxy(request: Request) {
    const url = new URL(request.url);

    // Token endpoints and cron jobs stay server-only.
    if (/^\/(?:internal|api\/v1\/auth)(?:\/|$)/.test(url.pathname)) {
        return new Response("Not found", { status: 404 });
    }

    if (!["GET", "HEAD", "OPTIONS"].includes(request.method)) {
        checkOrigin(request);
    }

    const target = new URL(apiOrigin());
    const feed = url.pathname.match(/^\/@([^/]+)\/([^/]+)\/rss\.xml$/);

    if (feed) {
        target.pathname = `/api/v1/users/${feed[1]}/tracks/${feed[2]}/rss.xml`;
    } else {
        target.pathname = url.pathname;
    }

    target.search = url.search;
    const headers = new Headers(request.headers);

    for (const name of [
        "host",
        "connection",
        "content-length",
        "authorization",
        "forwarded",
        "x-forwarded-host",
        "x-forwarded-proto",
    ]) {
        headers.delete(name);
    }

    const token = cookie(request, "kk_at");

    if (token) {
        headers.set("authorization", "Bearer " + token);
    }

    headers.set("x-timezone", timezone(request));

    headers.set("accept-encoding", "identity");
    let upstream: Response;

    try {
        upstream = await fetch(target, {
            method: request.method,
            headers,
            redirect: "manual",
            body: ["GET", "HEAD"].includes(request.method) ? undefined : request.body,
            duplex: "half",
            signal: AbortSignal.any([request.signal, AbortSignal.timeout(30000)]),
        } as RequestInit);
    } catch (error) {
        if (request.signal.aborted) {
            throw error;
        }

        reportServerError(error, request);

        return new Response("We couldn't reach kukijar. Please try again.", {
            status: 502,
        });
    }

    const out = new Headers(upstream.headers);

    for (const name of ["connection", "transfer-encoding", "content-encoding", "content-length"]) {
        out.delete(name);
    }

    const location = out.get("location");

    if (location?.startsWith(apiOrigin() + "/")) {
        out.set("location", location.slice(apiOrigin().length));
    }

    // Node's Fetch preserves distinct Set-Cookie values; never combine them with a comma.
    out.delete("set-cookie");

    for (const value of upstream.headers.getSetCookie()) {
        out.append("set-cookie", value);
    }

    return new Response(upstream.body, { status: upstream.status, headers: out });
}
