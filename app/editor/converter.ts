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
    start(src) {
      return src.indexOf("$");
    },
    tokenize(src) {
      const m = /^\$([^$\n]+)\$/.exec(src);
      if (!m) {
        return;
      }

      return { type: "inlineFormula", raw: m[0], tex: m[1] };
    },
  },
  parseMarkdown(token, helpers) {
    return helpers.applyMark("inlineFormula", [
      { type: "text", text: String(token.tex) },
    ]);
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
  function normalize(v: unknown): unknown {
    if (Array.isArray(v)) {
      return v.map(normalize);
    }

    if (v && typeof v === "object") {
      return Object.fromEntries(
        Object.entries(v)
          .sort(([a], [b]) => a.localeCompare(b))
          .filter(
            ([k, x]) => x !== null && !["target", "rel", "class"].includes(k),
          )
          .map(([k, x]) => [k, normalize(x)])
          .filter(
            ([k, x]) =>
              !(
                k === "attrs" &&
                x &&
                typeof x === "object" &&
                Object.keys(x).length === 0
              ),
          ),
      );
    }

    return v;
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

          const nodes = markdown.parse(block.md || "").content || [
            { type: "paragraph" },
          ];

          return {
            type: "kukiText",
            attrs: { original: block, fingerprint: fingerprint(nodes) },
            content: nodes,
          };
        })
      : [{ type: "kukiText", content: [{ type: "paragraph" }] }],
  };
}

export function docToBlocks(doc: JSONContent): Block[] {
  const blocks: Block[] = [];
  for (const node of doc.content || []) {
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

    const md = markdown.serialize({ type: "doc", content: nodes }).trim();
    if (md) {
      blocks.push({ ...original, type: "text", md });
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
  for (const b of blocks) {
    if (b.type === "text") {
      visit(markdown.parse(b.md || ""));
    } else {
      count += Array.from(
        ((b.text || "") + (b.source || "") + (b.tex || "")).replace(
          /[\r\n]/g,
          "",
        ),
      ).length;
    }
  }

  return count;
}
