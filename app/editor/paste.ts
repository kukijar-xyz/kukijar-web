import { MarkdownManager } from "@tiptap/markdown";
import { Fragment, Slice, type ResolvedPos } from "@tiptap/pm/model";
import { Attachment, chunkKit, InlineFormula } from "./converter";

const clipboard = new MarkdownManager({
    extensions: [
        ...chunkKit,
        InlineFormula,
        Attachment.extend({
            markdownTokenName: "code",
            parseMarkdown(token, helpers) {
                return helpers.createNode("kukiBlock", {
                    block: {
                        id: crypto.randomUUID(),
                        type: "code",
                        lang: token.lang || "",
                        text: token.text || "",
                    },
                });
            },
        }),
    ],
});

export function parseClipboardText(text: string, context: ResolvedPos, plain: boolean) {
    const schema = context.doc.type.schema;
    const marks = context.marks();

    function literal() {
        const paragraphs = text.split(/\r?\n/).map((line) => {
            if (!line) {
                return schema.nodes.paragraph.create();
            }

            return schema.nodes.paragraph.create(null, schema.text(line, marks));
        });

        return Slice.maxOpen(Fragment.fromArray(paragraphs));
    }

    if (plain || marks.some((mark) => mark.type.spec.code)) {
        return literal();
    }

    // Keep unsupported markup literal instead of dropping parts of the paste.
    const parser = clipboard.instance;
    let formatted = false;
    let unsupported = false;

    parser.walkTokens(parser.lexer(text), (token) => {
        switch (token.type) {
            case "space":
            case "paragraph":
            case "text":
            case "escape":
            case "br":
            case "list_item":
                break;
            case "link":
                if (!/^https?:\/\//i.test(token.href)) {
                    unsupported = true;
                }

                if (token.raw !== token.href) {
                    formatted = true;
                }

                break;
            case "list":
                if (token.ordered) {
                    unsupported = true;
                }

                formatted = true;
                break;
            case "strong":
            case "em":
            case "code":
            case "codespan":
            case "inlineFormula":
                formatted = true;
                break;
            default:
                unsupported = true;
        }
    });

    if (unsupported || !formatted) {
        return literal();
    }

    const parsed = schema.nodeFromJSON(clipboard.parse(text));

    return Slice.maxOpen(parsed.content);
}
