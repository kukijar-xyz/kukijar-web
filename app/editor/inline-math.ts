import { Plugin } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { InlineFormula } from "./converter";

function preview(tex: string, select: () => void) {
    const span = document.createElement("span");

    span.className = "inline-expression";
    span.textContent = tex;

    span.onmousedown = (event) => {
        event.preventDefault();
        select();
    };

    void Promise.all([import("katex"), import("katex/dist/katex.min.css")]).then(([katex]) => {
        katex.default.render(tex, span, { trust: false, throwOnError: false });
    });

    return span;
}

export const inlineFormula = InlineFormula.extend({
    addProseMirrorPlugins() {
        const { editor, type } = this;

        return [
            new Plugin({
                props: {
                    decorations(state) {
                        const decorations: Decoration[] = [];
                        const { selection, storedMarks } = state;

                        state.doc.descendants((node, from) => {
                            if (!node.isText || !type.isInSet(node.marks)) {
                                return;
                            }

                            const to = from + node.nodeSize;

                            // Keep the actual text editable at the caret. Only replace its appearance elsewhere.
                            if (
                                selection.empty &&
                                selection.from >= from &&
                                selection.from <= to &&
                                type.isInSet(storedMarks ?? selection.$from.marks())
                            ) {
                                return;
                            }

                            const tex = node.text!;

                            decorations.push(
                                Decoration.inline(from, to, { class: "math-source" }),
                                Decoration.widget(
                                    to,
                                    () =>
                                        preview(tex, () => {
                                            editor
                                                .chain()
                                                .focus()
                                                .setTextSelection({ from, to })
                                                .run();
                                        }),
                                    { key: from + ":" + tex, side: -1, marks: [] },
                                ),
                            );
                        });

                        return DecorationSet.create(state.doc, decorations);
                    },
                },
            }),
        ];
    },
});
