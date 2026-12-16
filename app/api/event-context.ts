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

export function authorHeaders(author?: Schema<"Person">) {
  return {
    "X-Author-ID": personId(author) || "",
    "X-Author-Handle": author?.handle || "",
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
