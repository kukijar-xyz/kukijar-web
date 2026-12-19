import { client } from "../../../api/client";
import type { Schema } from "../../../api/types";

export async function fetchOlder(cursor: string) {
    const { data } = await client.GET("/api/v1/notifications", {
        params: { query: { cursor } },
    });

    return data!;
}

export async function saveSettings(body: Schema<"NotificationSettings">) {
    const { data } = await client.PUT("/api/v1/notifications/settings", {
        body,
    });

    return data;
}
