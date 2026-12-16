import type { Schema } from "./types";

// Public Person and Read records can arrive without an ID.
export function personId(person?: Schema<"Person"> | null) {
  if (person && "id" in person && typeof person.id === "string") {
    return person.id;
  }
  if (person && "user_id" in person && typeof person.user_id === "string") {
    return person.user_id;
  }
}

export function authorProperties(author?: Schema<"Person">, result?: unknown) {
  let id = personId(author);
  if (
    result &&
    typeof result === "object" &&
    "author_id" in result &&
    typeof result.author_id === "string"
  ) {
    id = result.author_id;
  }
  return {
    author_id: id,
    author_handle: author?.handle,
  };
}

export function clubId(read?: Schema<"Read">) {
  if (read && "id" in read && typeof read.id === "string") {
    return read.id;
  }
  if (read && "club_id" in read && typeof read.club_id === "string") {
    return read.club_id;
  }
}
