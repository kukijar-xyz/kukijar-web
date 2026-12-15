import { visibleLength } from "./converter";
import type { Schema } from "../api/types";

export type Content = Schema<"Content">;

export type Chunk = Schema<"ChunkContent">;

export type Block = Chunk["blocks"][number];

export const emptyContent = (): Content => ({
  v: 1,
  title: "",
  step_id: "",
  chunks: [{ id: crypto.randomUUID(), blocks: [] }],
});

export function checkContent(content: Content) {
  if (Array.from(content.title || "").length > 100) {
    return "A title can be up to 100 characters.";
  }

  if (content.chunks.length > 10) {
    return "A kuki can have up to 10 chunks.";
  }

  if (
    content.chunks.flatMap((c) => c.blocks).filter((b) => b.type === "picture")
      .length > 4
  ) {
    return "A kuki can have up to 4 pictures.";
  }

  if (
    content.chunks.some((c) =>
      c.blocks.some((b) => Array.from(b.alt || "").length > 300),
    )
  ) {
    return "A picture description can be up to 300 characters.";
  }

  const tooLong = content.chunks.findIndex(
    (chunk) => visibleLength(chunk.blocks) > 1000,
  );
  if (tooLong !== -1) {
    return `Chunk ${tooLong + 1} can be up to 1,000 visible characters.`;
  }

  return "";
}
