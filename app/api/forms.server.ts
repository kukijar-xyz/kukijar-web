import { ApiError } from "./http.server";

export async function page<T>(run: () => Promise<T>) {
  try {
    return await run();
  } catch (error) {
    if (error instanceof ApiError) {
      throw new Response(error.message, { status: error.status });
    }

    throw error;
  }
}
