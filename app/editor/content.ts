import { visibleLength } from "./converter";
import type { Schema } from "@api/types";

export type Content = Schema<"Content">;

export type Chunk = Schema<"ChunkContent">;

export type Block = Chunk["blocks"][number];

export const emptyContent = (): Content => ({
    v: 1,
    title: "",
    step_id: "",
    chunks: [{ id: crypto.randomUUID(), blocks: [] }],
});

const DRAFT_MIN_WORDS = 3;

// Enough to start a draft: a few words across the title and body, or a picture.
export function hasWriting(content: Content) {
    const blocks = content.chunks.flatMap((chunk) => chunk.blocks);

    const parts = blocks.flatMap((block) => [block.md, block.text, block.tex, block.source]);
    const words = [content.title, ...parts].join(" ").match(/[\p{L}\p{N}]+/gu)?.length ?? 0;

    return words >= DRAFT_MIN_WORDS || blocks.some((block) => block.image_id);
}

export function checkContent(content: Content) {
    if (Array.from(content.title || "").length > 100) {
        return "A title can be up to 100 characters.";
    }

    if (content.chunks.length > 10) {
        return "A kuki can have up to 10 chunks.";
    }

    if (
        content.chunks.flatMap((chunk) => chunk.blocks).filter((block) => block.type === "picture")
            .length > 4
    ) {
        return "A kuki can have up to 4 pictures.";
    }

    if (
        content.chunks.some((chunk) =>
            chunk.blocks.some((block) => Array.from(block.alt || "").length > 300),
        )
    ) {
        return "A picture description can be up to 300 characters.";
    }

    const tooLong = content.chunks.findIndex((chunk) => visibleLength(chunk.blocks) > 1000);

    if (tooLong !== -1) {
        return `Chunk ${tooLong + 1} can be up to 1,000 visible characters.`;
    }

    return "";
}
