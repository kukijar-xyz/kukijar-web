import type { components } from "./schema";
export type Schema<K extends keyof components["schemas"]> =
  components["schemas"][K];
export type Me = Schema<"Me"> & {
  id?: string;
  theme?: "light" | "dark" | "system";
};
export type PostCardData = Schema<"Card"> & { title?: string };
export type ThreadData = Schema<"Thread"> & {
  title?: string;
  step_id?: string;
  deleted?: boolean;
};
