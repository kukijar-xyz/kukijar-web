import { redirect, type LoaderFunctionArgs } from "react-router";

export function loader({ request }: LoaderFunctionArgs) {
    const url = new URL(request.url);

    if (
        process.env.NODE_ENV !== "development" ||
        process.env.KUKIJAR_MOCK !== "1" ||
        !["127.0.0.1", "localhost"].includes(url.hostname)
    ) {
        throw new Response("Not found", { status: 404 });
    }

    const guest = url.searchParams.get("as") === "guest";

    return redirect("/", {
        headers: {
            "Set-Cookie": guest
                ? "kk_at=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0"
                : "kk_at=fixture-session; Path=/; HttpOnly; SameSite=Lax",
            "Cache-Control": "no-store",
        },
    });
}
