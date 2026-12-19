import { EditorView } from "@codemirror/view";
import { closeHistory } from "@tiptap/pm/history";
import { Selection, NodeSelection } from "@tiptap/pm/state";
import type { NodeViewProps } from "@tiptap/react";
import type { Block } from "./content";

function inputSelection(target: HTMLElement) {
    if (target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement) {
        return {
            from: target.selectionStart,
            to: target.selectionEnd,
            length: target.value.length,
        };
    }

    const code = EditorView.findFromDOM(target)?.state;

    if (code) {
        return {
            from: code.selection.main.from,
            to: code.selection.main.to,
            length: code.doc.length,
        };
    }
}

export function attachmentKeys({
    editor,
    getPos,
    node,
    block,
}: Pick<NodeViewProps, "editor" | "getPos" | "node"> & { block: Block }) {
    function leave(direction = 1, remove = false) {
        const position = getPos();

        if (position === undefined) {
            return;
        }

        const transaction = closeHistory(editor.state.tr);

        if (remove) {
            transaction.delete(position, position + node.nodeSize);
        }

        let target = position;

        if (direction > 0 && !remove) {
            target += node.nodeSize;
        }

        const selection = Selection.near(transaction.doc.resolve(target), direction);

        editor.view.dispatch(transaction.setSelection(selection).scrollIntoView());
        editor.view.focus();
    }

    function move(direction: number) {
        const position = getPos();

        if (position === undefined) {
            return;
        }

        const transaction = closeHistory(editor.state.tr);
        const before = transaction.doc.resolve(position).nodeBefore;
        const after = transaction.doc.resolve(position + node.nodeSize).nodeAfter;
        let target = position;

        if (direction < 0 && before) {
            target -= before.nodeSize;
        } else if (direction > 0 && after) {
            target += after.nodeSize;
        } else {
            return;
        }

        transaction.delete(position, position + node.nodeSize).insert(target, node);

        editor.view.dispatch(
            transaction
                .setSelection(NodeSelection.create(transaction.doc, target))
                .scrollIntoView(),
        );

        editor.view.focus();
    }

    function handleKey(event: React.KeyboardEvent) {
        if (
            event.nativeEvent.isComposing ||
            !(event.target instanceof HTMLElement) ||
            !event.currentTarget.contains(event.target) ||
            event.target.matches("select,button")
        ) {
            return;
        }

        const target = event.target;
        const modifierKey = event.ctrlKey || event.metaKey;
        const key = event.key.toLowerCase();

        if (modifierKey && (key === "z" || key === "y")) {
            if (event.shiftKey || key === "y") {
                editor.commands.redo();
            } else {
                editor.commands.undo();
            }
        } else if (event.altKey && key === "arrowup") {
            move(-1);
        } else if (event.altKey && key === "arrowdown") {
            move(1);
        } else if (
            key === "escape" ||
            (key === "enter" && (modifierKey || event.target instanceof HTMLInputElement))
        ) {
            leave();
        } else if (
            !event.shiftKey &&
            !modifierKey &&
            !event.altKey &&
            ["arrowup", "arrowdown", "backspace"].includes(key)
        ) {
            const range = inputSelection(target);

            if (!range || range.from !== range.to) {
                return;
            }

            if (key === "arrowup" && range.from === 0) {
                leave(-1);
            } else if (key === "arrowdown" && range.to === range.length) {
                leave();
            } else if (
                key === "backspace" &&
                !range.length &&
                !block.text &&
                !block.source &&
                !block.tex
            ) {
                leave(-1, true);
            } else {
                return;
            }
        } else {
            return;
        }

        event.preventDefault();
        event.stopPropagation();
    }

    return { handleKey, remove: () => leave(1, true) };
}
