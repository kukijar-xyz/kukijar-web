import { Mark, Node, type JSONContent } from "@tiptap/core";
import { MarkdownManager } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";
import type { Block } from "./content";

export const InlineFormula = Mark.create({
    name: "inlineFormula",
    code: true,
    excludes: "_",
    parseHTML() {
        return [{ tag: "var" }];
    },
    renderHTML() {
        return ["var", 0];
    },
    markdownTokenizer: {
        name: "inlineFormula",
        level: "inline",
        start(source) {
            return source.indexOf("$");
        },
        tokenize(source) {
            const match = /^\$([^$\n]+)\$/.exec(source);

            if (!match) {
                return;
            }

            return { type: "inlineFormula", raw: match[0], tex: match[1] };
        },
    },
    parseMarkdown(token, helpers) {
        return helpers.applyMark("inlineFormula", [{ type: "text", text: String(token.tex) }]);
    },
    renderMarkdown(node, helpers) {
        return "$" + helpers.renderChildren(node.content || []) + "$";
    },
});

const TextBlock = Node.create({
    name: "kukiText",
    content: "block+",
    defining: true,
    addAttributes() {
        return { original: { default: null }, fingerprint: { default: null } };
    },
    parseHTML() {
        return [{ tag: "div[data-kuki-text]" }];
    },
    renderHTML() {
        return ["div", { "data-kuki-text": "" }, 0];
    },
});

export const Attachment = Node.create({
    name: "kukiBlock",
    atom: true,
    draggable: true,
    addAttributes() {
        return { block: { default: { type: "code", text: "" } } };
    },
    parseHTML() {
        return [{ tag: "div[data-kuki-block]" }];
    },
    renderHTML() {
        return ["div", { "data-kuki-block": "" }];
    },
});

const textKit = StarterKit.configure({
    trailingNode: { notAfter: ["kukiText"] },
    heading: false,
    blockquote: false,
    codeBlock: false,
    horizontalRule: false,
    orderedList: false,
    strike: false,
    underline: false,
    link: { openOnClick: false, protocols: ["http", "https"] },
});

// Attachments belong between text blocks, never inside serialized Markdown.
export const chunkKit = [
    textKit.configure({ document: false }),
    Node.create({
        name: "doc",
        topNode: true,
        content: "(block | kukiText | kukiBlock)+",
    }),
    TextBlock,
];

export const markdown = new MarkdownManager({
    extensions: [textKit, InlineFormula],
});

function fingerprint(value: unknown): string {
    function normalize(node: unknown): unknown {
        if (Array.isArray(node)) {
            return node.map(normalize);
        }

        if (node && typeof node === "object") {
            return Object.fromEntries(
                Object.entries(node)
                    .sort(([left], [right]) => left.localeCompare(right))
                    .filter(
                        ([key, child]) =>
                            child !== null && !["target", "rel", "class"].includes(key),
                    )
                    .map(([key, child]) => [key, normalize(child)])
                    .filter(
                        ([key, child]) =>
                            !(
                                key === "attrs" &&
                                child &&
                                typeof child === "object" &&
                                Object.keys(child).length === 0
                            ),
                    ),
            );
        }

        return node;
    }

    return JSON.stringify(normalize(value));
}

export function blocksToDoc(blocks: Block[]): JSONContent {
    return {
        type: "doc",
        content: blocks.length
            ? blocks.map((block) => {
                  if (block.type !== "text") {
                      return { type: "kukiBlock", attrs: { block } };
                  }

                  const nodes = markdown.parse(block.md || "").content || [{ type: "paragraph" }];

                  return {
                      type: "kukiText",
                      attrs: { original: block, fingerprint: fingerprint(nodes) },
                      content: nodes,
                  };
              })
            : [{ type: "kukiText", content: [{ type: "paragraph" }] }],
    };
}

export function docToBlocks(content: JSONContent): Block[] {
    const blocks: Block[] = [];

    for (const node of content.content || []) {
        if (node.type === "kukiBlock") {
            blocks.push(structuredClone(node.attrs!.block));
            continue;
        }

        const nodes = node.type === "kukiText" ? node.content || [] : [node];
        const original = node.attrs?.original as Block | undefined;

        if (original && node.attrs?.fingerprint === fingerprint(nodes)) {
            blocks.push({ ...original });
            continue;
        }

        const serialized = markdown.serialize({ type: "doc", content: nodes }).trim();

        if (serialized) {
            blocks.push({ ...original, type: "text", md: serialized });
        }
    }

    return blocks;
}

export function visibleLength(blocks: Block[]) {
    let count = 0;

    function visit(node: JSONContent) {
        if (node.type === "text") {
            count += Array.from((node.text || "").replace(/[\r\n]/g, "")).length;
        }

        node.content?.forEach(visit);
    }

    for (const block of blocks) {
        if (block.type === "text") {
            visit(markdown.parse(block.md || ""));
        } else {
            count += Array.from(
                ((block.text || "") + (block.source || "") + (block.tex || "")).replace(
                    /[\r\n]/g,
                    "",
                ),
            ).length;
        }
    }

    return count;
}
