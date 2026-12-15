import type { components, paths } from "./schema";

export type Schema<K extends keyof components["schemas"]> =
  components["schemas"][K];

export type Me = Schema<"Me"> & {
  id?: string;
  theme?: "light" | "dark" | "system";
};

export type PostCardData = Schema<"Card"> & {
  title?: string;
  chapter?: { n: number; title: string };
};

export type DraftData = Schema<"Draft"> & {
  image_urls?: Record<string, string>;
};

export type ThreadData = Schema<"Thread"> & {
  image_urls?: Record<string, string>;
  title?: string;
  read_minutes?: number;
  track?: { description?: string; cadence?: string };
  step_id?: string;
  step_title?: string;
  deleted?: boolean;
};

// Expected API addition, tracked in docs/api-gaps.md.
export type ApiPaths = paths & {
  "/api/v1/posts/{id}/review": {
    post: {
      parameters: { path: { id: string } };
      responses: { 204: { content?: never } };
    };
  };
  "/api/v1/me": {
    patch: {
      requestBody: { content: { "application/json": { theme?: Me["theme"] } } };
    };
  };
};
