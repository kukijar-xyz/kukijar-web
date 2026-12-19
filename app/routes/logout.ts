import { redirect, type ActionFunctionArgs } from "react-router";
import { checkOrigin } from "../api/http.server";

export function action({ request }: ActionFunctionArgs) {
    checkOrigin(request);
    const headers = new Headers();

    for (const name of ["kk_at", "kk_rt", "kk_renewed"]) {
        headers.append(
            "Set-Cookie",
            name +
                "=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0" +
                (new URL(request.url).protocol === "https:" ? "; Secure" : ""),
        );
    }

    return redirect("/login?signedout=1", { status: 303, headers });
}
