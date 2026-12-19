import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";
import { Bold, Code, Italic, Link2, List, Superscript } from "lucide-react";
import { ToolButton } from "./tool-button";

export function FormatTools({
    editor,
    toolClass,
    onLink,
}: {
    editor: Editor;
    toolClass: string;
    onLink: () => void;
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

    return (
        <>
            <ToolButton
                icon={Bold}
                label="Bold"
                pressed={active.bold}
                className={toolClass}
                onClick={() => editor.chain().focus().toggleBold().run()}
            />
            <ToolButton
                icon={Italic}
                label="Italic"
                pressed={active.italic}
                className={toolClass}
                onClick={() => editor.chain().focus().toggleItalic().run()}
            />
            <ToolButton
                icon={Link2}
                label="Link"
                title="Link (Ctrl/⌘ K)"
                pressed={active.link}
                className={toolClass}
                onClick={onLink}
            />
            <ToolButton
                icon={List}
                label="List"
                pressed={active.list}
                className={toolClass}
                onClick={() => editor.chain().focus().toggleBulletList().run()}
            />
            <ToolButton
                icon={Code}
                label="Code in a sentence"
                pressed={active.code}
                className={toolClass}
                onClick={() => editor.chain().focus().toggleCode().run()}
            />
            {editor.schema.marks.inlineFormula && (
                <ToolButton
                    icon={Superscript}
                    label="Inline math"
                    pressed={active.math}
                    className={toolClass}
                    onClick={() => editor.chain().focus().toggleMark("inlineFormula").run()}
                />
            )}
        </>
    );
}
