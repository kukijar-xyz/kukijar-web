import { client } from "../../../api/client";

export function createInvite(form: FormData) {
    return client.POST("/api/v1/invites", {
        body: {
            for_name: String(form.get("for_name") || ""),
            note: String(form.get("note") || ""),
        },
    });
}
