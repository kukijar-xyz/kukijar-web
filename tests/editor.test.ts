import { describe, it, expect } from "vitest";
import { parseClipboardText } from "@editor/paste";
import { getSchema } from "@tiptap/core";
import {
    blocksToDoc,
    docToBlocks,
    visibleLength,
    chunkKit,
    InlineFormula,
    Attachment,
} from "@editor/converter";
import { checkContent, emptyContent, hasWriting } from "@editor/content";
import type { Block } from "@editor/content";

const blocks: Block[] = [
    {
        id: "t1",
        type: "text",
        md: "A **proof**, _why_, [source](<https://example.com/a_(b)>), and \\*literal\\*.",
    },
    { type: "text", md: "- First\n- Second\n\nUse `x` and $x^2$." },
    {
        id: "a1",
        type: "code",
        text: 'const s = "a\\nb";\n',
        lang: "js",
        lang_auto: true,
    },
    { id: "a2", type: "quote", text: "A quote\nwith a line", source: "A source" },
    { id: "a3", type: "picture", image_id: "image-1", alt: "Diagram of a tree" },
    { id: "a4", type: "formula", tex: "\\sum_{i=0}^n i" },
    { id: "a5", type: "diagram", text: "flowchart LR\n A --> B" },
];

describe("stored content", () => {
    it("round trips every block through the actual ProseMirror schema", () => {
        const schema = getSchema([...chunkKit, InlineFormula, Attachment]);
        const doc = schema.nodeFromJSON(blocksToDoc(blocks)).toJSON();

        expect(docToBlocks(doc)).toEqual(blocks);
    });

    it("preserves TeX when surrounding text changes", () => {
        const md = "Use $\\frac{x_1}{2}$ here.";
        const doc = blocksToDoc([{ type: "text", md }]);

        doc.content![0].content![0].content![0].text = "Keep ";
        expect(docToBlocks(doc)).toEqual([{ type: "text", md: md.replace("Use", "Keep") }]);
    });

    it.each([
        "\\# a heading",
        "\\> a quote",
        "\\- not a list",
        "1\\. not ordered",
        "\\$ literal",
        "<tag>",
        "a & b",
        "Use `` a`b ``",
    ])("preserves an unchanged escape case: %s", (md) => {
        const b: Block[] = [{ type: "text", md }];

        expect(docToBlocks(blocksToDoc(b))).toEqual(b);
    });

    it("counts visible characters, not URLs, markup, alt or line breaks", () => {
        expect(
            visibleLength([
                { type: "text", md: "**Hi** [x](https://example.com) $ab$" },
                { type: "picture", alt: "free" },
                { type: "code", text: "a\nb" },
            ]),
        ).toBe(9);
    });
});

describe("posting limits", () => {
    it("counts Unicode code points and ignores formatting and link URLs", () => {
        const content = {
            chunks: [
                {
                    id: "c1",
                    blocks: [{ type: "text" as const, md: `**${"🍪".repeat(1000)}**` }],
                },
            ],
        };

        expect(checkContent(content)).toBe("");
        content.chunks[0].blocks[0].md += "a";
        expect(checkContent(content)).toBe("Chunk 1 can be up to 1,000 visible characters.");
    });

    it("counts attachment source and formula text toward the chunk limit", () => {
        expect(
            checkContent({
                chunks: [
                    {
                        id: "c1",
                        blocks: [{ type: "quote", text: "x".repeat(995), source: "author" }],
                    },
                ],
            }),
        ).toContain("Chunk 1");
    });

    it("limits pictures across the whole kuki", () => {
        expect(
            checkContent({
                chunks: Array.from({ length: 5 }, (_, i) => ({
                    id: String(i),
                    blocks: [{ type: "picture", image_id: String(i) }],
                })),
            }),
        ).toBe("A kuki can have up to 4 pictures.");
    });
});

describe("clipboard", () => {
    const schema = getSchema([...chunkKit, InlineFormula, Attachment]);
    const caret = schema.nodeFromJSON(blocksToDoc([])).resolve(2);

    it.each([
        ["**literal**", true],
        ["**keep** ![description](https://example.org/p.png)", false],
        ["[unsafe](javascript:alert(1))", false],
        ["**keep** <button>raw markup</button>", false],
    ] as const)("preserves %s as plain text", (text, plain) => {
        const paste = parseClipboardText(text, caret, plain);

        expect(paste.content.firstChild?.textContent).toBe(text);
        expect(paste.content.firstChild?.firstChild?.marks).toEqual([]);
    });
});

describe("hasWriting", () => {
    const withText = (title: string, md?: string) => ({
        ...emptyContent(),
        title,
        chunks: [{ id: "c", blocks: md ? [{ type: "text" as const, md }] : [] }],
    });

    it("needs three words across the title and body", () => {
        expect(hasWriting(emptyContent())).toBe(false);
        expect(hasWriting(withText("Two words"))).toBe(false);
        expect(hasWriting(withText("", "**Two** -"))).toBe(false);
        expect(hasWriting(withText("Two words", "third"))).toBe(true);
        expect(hasWriting(withText("", "Three whole words"))).toBe(true);
    });

    it("counts a picture on its own", () => {
        const content = emptyContent();

        content.chunks[0].blocks = [{ type: "picture", image_id: "img-1" }];
        expect(hasWriting(content)).toBe(true);
    });
});
