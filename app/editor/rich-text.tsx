import { Markdown } from "@tiptap/markdown";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Textarea } from "@components/ui";
import { plainNewLine } from "./plain-new-line";
import { EditorToolbar } from "./toolbar";

export const textExtensions = [
    StarterKit.configure({
        heading: false,
        blockquote: false,
        codeBlock: false,
        horizontalRule: false,
        orderedList: false,
        strike: false,
        underline: false,
        link: { openOnClick: false, protocols: ["http", "https"] },
    }),
    Markdown,
    plainNewLine,
];

export function RichText({
    value,
    onChange,
    name,
    label,
}: {
    value: string;
    onChange: (value: string) => void;
    name?: string;
    label: string;
}) {
    const editor = useEditor({
        extensions: textExtensions,
        content: value,
        contentType: "markdown",
        immediatelyRender: false,
        editorProps: {
            attributes: {
                "aria-label": label,
                role: "textbox",
                "aria-multiline": "true",
            },
        },
        onUpdate: ({ editor }) => onChange(editor.getMarkdown()),
    });

    if (!editor) {
        return (
            <Textarea
                aria-label={label}
                name={name}
                defaultValue={value}
                onChange={(event) => onChange(event.target.value)}
            />
        );
    }

    return (
        <>
            <EditorContent editor={editor} />
            <EditorToolbar editor={editor} />
            {name && <input type="hidden" name={name} value={value} />}
        </>
    );
}
