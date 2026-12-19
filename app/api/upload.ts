import { RequestError } from "./client";

async function post(body: object) {
  const response = await fetch("/uploads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new RequestError(
      response.status,
      data?.error?.message || "The upload failed. Please try again.",
    );
  }

  return data;
}

// The file goes straight to the bucket. Then this server cleans it and returns the path for the API.
export async function uploadImage(
  file: File,
  kind: "picture" | "avatar" | "cover",
): Promise<{ path: string; width: number; height: number }> {
  const { key, url } = await post({ type: file.type, size: file.size });
  const response = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  });
  if (!response.ok) {
    throw new RequestError(
      response.status,
      "The upload failed. Please try again.",
    );
  }

  return post({ key, kind });
}
