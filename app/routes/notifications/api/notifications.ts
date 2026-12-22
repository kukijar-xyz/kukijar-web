import { client } from "@api/client";
import type { Schema } from "@api/types";

export async function fetchOlder(cursor: string) {
    const { data } = await client.GET("/api/v1/notifications", {
        params: { query: { cursor } },
    });

    return data!;
}

// Sends only the switches that changed; the answer has all of them.
export async function saveSettings(body: Schema<"NotificationSettings">) {
    const { data } = await client.PATCH("/api/v1/notifications/settings", {
        body,
    });

    return data;
}
