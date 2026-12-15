import { data } from "react-router";
import { ApiError, checkOrigin, requireViewer } from "./http.server";
export async function mutation<T>(
  request: Request,
  run: (form: FormData) => Promise<T>,
) {
  checkOrigin(request);
  await requireViewer(request);
  try {
    return await run(await request.formData());
  } catch (error) {
    if (error instanceof ApiError)
      return data(
        { error: error.message, field: error.field },
        { status: error.status },
      );
    throw error;
  }
}
export const value = (form: FormData, key: string) =>
  String(form.get(key) || "");
export async function page<T>(run: () => Promise<T>) {
  try {
    return await run();
  } catch (error) {
    if (error instanceof ApiError)
      throw new Response(error.message, { status: error.status });
    throw error;
  }
}
