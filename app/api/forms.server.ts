import { reportServerError } from "@app/analytics.server";
import { ApiError } from "./http.server";

export async function page<T>(run: () => Promise<T>) {
    try {
        return await run();
    } catch (error) {
        if (error instanceof ApiError) {
            if (error.status >= 500) {
                reportServerError(error);
            }

            throw new Response(error.message, { status: error.status });
        }

        throw error;
    }
}
