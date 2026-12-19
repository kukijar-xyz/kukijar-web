import type { components, paths } from "./schema";

export type Schema<K extends keyof components["schemas"]> = components["schemas"][K];

export type Me = Schema<"Me">;
export type PostCardData = Schema<"Card">;
export type ThreadData = Schema<"Thread">;
export type TrackInfo =
    paths["/api/v1/users/{handle}/tracks/{slug}"]["get"]["responses"][200]["content"]["application/json"];
export type DeletedPost =
    paths["/api/v1/posts/{id}"]["delete"]["responses"][200]["content"]["application/json"];
