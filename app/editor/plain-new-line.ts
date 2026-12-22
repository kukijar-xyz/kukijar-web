import { Extension } from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";

// A new line starts plain: bold, italic, inline code and math don't carry over.
export const plainNewLine = Extension.create<object, { enter: boolean }>({
    name: "plainNewLine",
    // Before the list and paragraph keys, which then split the line as usual.
    priority: 1000,

    addStorage() {
        return { enter: false };
    },

    addKeyboardShortcuts() {
        const mark = () => {
            this.storage.enter = true;

            return false;
        };

        return { Enter: mark, "Shift-Enter": mark };
    },

    addProseMirrorPlugins() {
        const { storage } = this;

        return [
            new Plugin({
                // Wait for the change that adds the line: a selection-only transaction can come first.
                appendTransaction(transactions, _, state) {
                    if (!storage.enter || !transactions.some((tr) => tr.docChanged)) {
                        return null;
                    }

                    storage.enter = false;

                    return state.tr.setStoredMarks([]);
                },
            }),
        ];
    },
});
