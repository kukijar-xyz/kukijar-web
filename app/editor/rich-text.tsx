import { Markdown } from "@tiptap/markdown";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Button, Row, Textarea } from "../components/ui";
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
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }
  return (
    <>
      <Row>
        {(["bold", "italic", "bulletList"] as const).map((mark) => (
          <Button
            key={mark}
            type="button"
            size="small"
            variant="ghost"
            aria-pressed={editor.isActive(mark)}
            onClick={() => {
              if (mark === "bold") {
                editor.chain().focus().toggleBold().run();
              }
              if (mark === "italic") {
                editor.chain().focus().toggleItalic().run();
              }
              if (mark === "bulletList") {
                editor.chain().focus().toggleBulletList().run();
              }
            }}
          >
            {mark === "bold" ? "Bold" : mark === "italic" ? "Italic" : "List"}
          </Button>
        ))}
        <Button
          type="button"
          size="small"
          variant="ghost"
          onClick={() => {
            const href = window.prompt(
              "Link address",
              editor.getAttributes("link").href || "https://",
            );
            if (href && /^https?:\/\//i.test(href)) {
              editor.chain().focus().setLink({ href }).run();
            }
          }}
        >
          Link
        </Button>
      </Row>
      <EditorContent editor={editor} />
      {name && <input type="hidden" name={name} value={value} />}
    </>
  );
}
