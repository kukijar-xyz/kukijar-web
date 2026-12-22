import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";
import { Bold, Code, Italic, Link2, List, Superscript } from "lucide-react";
import { ToolButton } from "./tool-button";

export type Tool = "bold" | "italic" | "link" | "list" | "code" | "math";

const kukiTools: Tool[] = ["bold", "italic", "link", "list", "code", "math"];

export function FormatTools({
    editor,
    toolClass,
    onLink,
    tools = kukiTools,
}: {
    editor: Editor;
    toolClass: string;
    onLink: () => void;
    tools?: Tool[];
}) {
    const active = useEditorState({
        editor,
        selector: ({ editor }) => ({
            bold: editor.isActive("bold"),
            italic: editor.isActive("italic"),
            list: editor.isActive("bulletList"),
            code: editor.isActive("code"),
            math: !!editor.schema.marks.inlineFormula && editor.isActive("inlineFormula"),
            link: editor.isActive("link"),
        }),
    });

    const buttons = {
        bold: {
            icon: Bold,
            label: "Bold",
            pressed: active.bold,
            run: () => editor.chain().focus().toggleBold().run(),
        },
        italic: {
            icon: Italic,
            label: "Italic",
            pressed: active.italic,
            run: () => editor.chain().focus().toggleItalic().run(),
        },
        link: {
            icon: Link2,
            label: "Link",
            title: "Link (Ctrl/⌘ K)",
            pressed: active.link,
            run: onLink,
        },
        list: {
            icon: List,
            label: "List",
            pressed: active.list,
            run: () => editor.chain().focus().toggleBulletList().run(),
        },
        code: {
            icon: Code,
            label: "Code in a sentence",
            pressed: active.code,
            run: () => editor.chain().focus().toggleCode().run(),
        },
        math: {
            icon: Superscript,
            label: "Inline math",
            pressed: active.math,
            run: () => editor.chain().focus().toggleMark("inlineFormula").run(),
        },
    };

    return (
        <>
            {tools
                .filter((tool) => tool !== "math" || editor.schema.marks.inlineFormula)
                .map((tool) => {
                    const { run, ...button } = buttons[tool];

                    return (
                        <ToolButton
                            key={tool}
                            {...button}
                            data-tool={tool}
                            className={toolClass}
                            onClick={run}
                        />
                    );
                })}
        </>
    );
}
