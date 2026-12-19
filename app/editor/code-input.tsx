import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { defaultKeymap, indentWithTab } from "@codemirror/commands";
import {
    bracketMatching,
    HighlightStyle,
    LanguageDescription,
    syntaxHighlighting,
} from "@codemirror/language";
import { languages } from "@codemirror/language-data";
import { Compartment } from "@codemirror/state";
import { EditorView, keymap, placeholder } from "@codemirror/view";
import { tags } from "@lezer/highlight";
import { useLayoutEffect, useRef } from "react";

const language = new Compartment();

const colors = HighlightStyle.define([
    {
        tag: [tags.keyword, tags.typeName, tags.function(tags.variableName)],
        color: "var(--code-fn)",
    },
    { tag: [tags.string, tags.inserted], color: "var(--code-str)" },
    { tag: tags.deleted, color: "var(--code-deleted)" },
    { tag: tags.meta, color: "var(--code-fn)" },
    { tag: [tags.number, tags.bool], color: "var(--code-num)" },
    { tag: tags.comment, color: "var(--code-head)" },
]);

const extensions = [
    EditorView.contentAttributes.of({
        "aria-label": "Code",
        autocapitalize: "off",
        autocorrect: "off",
    }),
    EditorView.theme(
        {
            "&.cm-focused": { outline: "none" },
            ".cm-scroller": { fontFamily: "inherit", lineHeight: "inherit" },
            ".cm-content": {
                padding: "4px 0 12px",
                minHeight: "calc(2lh + 16px)",
                caretColor: "currentColor",
            },
            ".cm-line": { padding: "0 14px" },
            ".cm-placeholder": { color: "var(--code-head)" },
        },
        { dark: true },
    ),
    placeholder("Paste your code"),
    closeBrackets(),
    bracketMatching(),
    keymap.of([...closeBracketsKeymap, indentWithTab, ...defaultKeymap]),
    syntaxHighlighting(colors),
    language.of([]),
];

export function CodeInput({
    text,
    lang,
    onChange,
}: {
    text: string;
    lang?: string;
    onChange: (text: string) => void;
}) {
    const host = useRef<HTMLDivElement>(null);
    const view = useRef<EditorView | null>(null);
    const change = useRef(onChange);

    change.current = onChange;

    useLayoutEffect(() => {
        const editor = new EditorView({
            parent: host.current!,
            doc: text,
            extensions: [
                extensions,
                EditorView.updateListener.of((update) => {
                    if (
                        update.docChanged &&
                        !update.transactions.some((transaction) => transaction.isUserEvent("sync"))
                    ) {
                        change.current(update.state.doc.toString());
                    }
                }),
            ],
        });

        view.current = editor;

        return () => editor.destroy();
    }, []);

    useLayoutEffect(() => {
        const editor = view.current!;
        const current = editor.state.doc.toString();

        if (current === text) {
            return;
        }

        // Tiptap owns undo and redo for the whole chunk. Keep the caret beside the edit.
        let end = text.length;
        let previous = current.length;

        while (end && previous && current[previous - 1] === text[end - 1]) {
            end--;
            previous--;
        }

        editor.dispatch({
            userEvent: "sync",
            changes: { from: 0, to: current.length, insert: text },
            selection: { anchor: end },
        });
    }, [text]);

    useLayoutEffect(() => {
        const editor = view.current!;
        let active = true;
        const description = LanguageDescription.matchLanguageName(languages, lang || "", false);

        async function loadLanguage() {
            const support = await description?.load().catch(() => null);

            if (active) {
                editor.dispatch({ effects: language.reconfigure(support ?? []) });
            }
        }

        void loadLanguage();

        return () => {
            active = false;
        };
    }, [lang]);

    return (
        <div
            ref={host}
            className="min-w-0 font-mono text-base leading-excerpt desktop:text-caption"
        />
    );
}
