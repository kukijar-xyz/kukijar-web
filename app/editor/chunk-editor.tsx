import { useMutation } from "@tanstack/react-query";
import { NodeSelection } from "@tiptap/pm/state";
import { parseClipboardText } from "./paste";
import { EditorContent, ReactNodeViewRenderer, useEditor } from "@tiptap/react";
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { Plus, Quote, Image, Sigma, SquareCode, Workflow } from "lucide-react";
import { inlineFormula } from "./inline-math";
import { EditorToolbar } from "./toolbar";
import type { Tool } from "./toolbar/format-tools";
import { client } from "@api/client";
import { uploadImage } from "@api/upload";
import { Button, ErrorToast, Input, Menu, MenuItem, Stack } from "@components/ui";
import { pendingPicture, picturePreview } from "./picture-preview";
import { plainNewLine } from "./plain-new-line";
import { AttachmentView } from "./attachment-view";
import type { Block, Chunk } from "./content";
import { Attachment, blocksToDoc, docToBlocks, chunkKit, visibleLength } from "./converter";

type Kind = Exclude<Block["type"], "text">;

const kindItems: Record<Kind, [typeof Quote, string]> = {
    quote: [Quote, "Quote"],
    picture: [Image, "Picture"],
    formula: [Sigma, "Formula"],
    code: [SquareCode, "Code"],
    diagram: [Workflow, "Diagram"],
};

const kukiKinds: Kind[] = ["quote", "picture", "formula", "code", "diagram"];

const attachment = Attachment.extend({
    addNodeView() {
        return ReactNodeViewRenderer(AttachmentView);
    },
});

export function ChunkEditor({
    chunk,
    focusOnCreate,
    active,
    disabled,
    onChange,
    onImage,
    kinds = kukiKinds,
    addLabel = "Add a quote, picture, formula, code or diagram",
    tools,
    label = "Chunk text",
    placeholder,
    actions,
}: {
    chunk: Chunk;
    focusOnCreate: boolean;
    active: boolean;
    disabled: boolean;
    onChange: (blocks: Block[]) => void;
    onImage: (id: string, url: string) => void;
    // A comment offers fewer attachments and tools, in its own order.
    kinds?: Kind[];
    addLabel?: string;
    tools?: Tool[];
    label?: string;
    placeholder?: string;
    // Buttons after the toolbar, such as a comment's Cancel and Comment.
    actions?: ReactNode;
}) {
    const addedBlock = useRef<string | null>(null);
    const picturePosition = useRef<number | null>(null);
    const upload = useRef<HTMLInputElement>(null);
    const preview = useRef("");

    const editor = useEditor({
        extensions: [...chunkKit, attachment, inlineFormula, picturePreview, plainNewLine],
        content: blocksToDoc(chunk.blocks),
        immediatelyRender: false,
        onTransaction: ({ transaction }) => {
            if (picturePosition.current !== null && transaction.docChanged) {
                picturePosition.current = transaction.mapping.map(picturePosition.current, -1);
            }
        },
        onUpdate: ({ editor }) => onChange(docToBlocks(editor.getJSON())),
        editorProps: {
            attributes: {
                "aria-label": label,
                ...(placeholder && { "data-placeholder": placeholder }),
                role: "textbox",
                "aria-multiline": "true",
            },
            handleKeyDown(view, event) {
                const { selection } = view.state;

                if (
                    event.isComposing ||
                    !(selection instanceof NodeSelection) ||
                    selection.node.type.name !== "kukiBlock" ||
                    event.key !== "Enter"
                ) {
                    return false;
                }

                const element = view.nodeDOM(selection.from);

                if (!(element instanceof HTMLElement)) {
                    return false;
                }

                const input = element.querySelector<HTMLElement>(
                    "textarea,input,.cm-content,button[aria-label$='alt text']",
                );

                input?.focus();

                return !!input;
            },
            clipboardTextParser: parseClipboardText,
            handlePaste(view, event) {
                const file = event.clipboardData?.files[0];

                if (!file?.type.startsWith("image/") || picturePosition.current !== null) {
                    return false;
                }

                picturePosition.current = view.state.selection.head;
                picture.mutate(file);

                return true;
            },
        },
    });

    useLayoutEffect(() => {
        // Tiptap autofocus runs later and can steal focus from the next click.
        if (editor && focusOnCreate) {
            editor.commands.focus("end");
        }
    }, [editor, focusOnCreate]);

    useEffect(() => {
        if (
            editor &&
            JSON.stringify(docToBlocks(editor.getJSON())) !== JSON.stringify(chunk.blocks)
        ) {
            editor.commands.setContent(blocksToDoc(chunk.blocks), {
                emitUpdate: false,
            });
        }
    }, [editor, chunk.blocks]);

    useEffect(() => {
        editor?.setEditable(!disabled);
    }, [editor, disabled]);

    const add = (type: Block["type"], extra: Partial<Block> = {}) => {
        if (!editor) {
            return;
        }

        const id = crypto.randomUUID();
        const position = picturePosition.current ?? editor.state.selection.head;
        const moved = position !== editor.state.selection.head;

        editor.commands.insertContentAt(
            position,
            {
                type: "kukiBlock",
                attrs: { block: { id, type, ...extra } },
            },
            { updateSelection: !moved },
        );

        if (type === "picture") {
            if (active && !moved) {
                editor.commands.focus();
            }
        } else {
            // The menu focuses the attachment input when it closes.
            addedBlock.current = id;
        }
    };

    const picture = useMutation({
        mutationKey: ["composer-picture", chunk.id],
        mutationFn: async (file: File) => {
            if (!["image/jpeg", "image/png", "image/gif", "image/webp"].includes(file.type)) {
                throw new Error("Choose a JPEG, PNG, GIF or WebP picture.");
            }

            if (file.size > 5 * 1024 * 1024) {
                throw new Error("Choose a picture smaller than 5 MB.");
            }

            if (editor && picturePosition.current !== null) {
                preview.current = URL.createObjectURL(file);

                editor.view.dispatch(
                    editor.state.tr.setMeta(pendingPicture, {
                        pos: picturePosition.current,
                        src: preview.current,
                    }),
                );
            }

            const { data } = await client.POST("/api/v1/images", {
                body: await uploadImage(file, "picture"),
            });

            if (!data?.id || !data.url) {
                throw new Error("The server did not confirm the picture upload. Please try again.");
            }

            return data;
        },
        onSuccess: (image) => {
            if (!editor || editor.isDestroyed) {
                return;
            }

            onImage(image.id!, image.url!);
            add("picture", { image_id: image.id, alt: "" });
        },
        onSettled: () => {
            if (editor && !editor.isDestroyed) {
                editor.view.dispatch(editor.state.tr.setMeta(pendingPicture, null));
            }

            URL.revokeObjectURL(preview.current);
            picturePosition.current = null;

            if (upload.current) {
                upload.current.value = "";
            }
        },
    });

    return (
        <Stack className="chunk-content">
            <EditorContent editor={editor} />
            {editor && active && (
                <EditorToolbar editor={editor} tools={tools} actions={actions}>
                    <Menu
                        className="attachment-menu w-51 rounded-tile p-1.5 shadow-[0_14px_34px_rgb(var(--shade)/15%)]"
                        align="start"
                        sideOffset={8}
                        collisionPadding={12}
                        onCloseAutoFocus={(event) => {
                            const id = addedBlock.current;

                            addedBlock.current = null;

                            if (!id || editor.isDestroyed) {
                                return;
                            }

                            const input = editor.view.dom.querySelector<HTMLElement>(
                                `[data-block-id="${id}"] :is(textarea,input,.cm-content)`,
                            );

                            if (input) {
                                event.preventDefault();
                                input.focus();
                            }
                        }}
                        trigger={
                            <Button
                                type="button"
                                className="size-11 flex-none rounded-full bg-transparent p-0 text-ink hover:bg-transparent data-[state=open]:bg-soft desktop:size-9"
                                disabled={picture.isPending}
                                aria-label={addLabel}
                            >
                                <Plus size={18} aria-hidden="true" />
                            </Button>
                        }
                    >
                        {kinds.map((kind) => {
                            const [Icon, name] = kindItems[kind];

                            return (
                                <MenuItem
                                    key={kind}
                                    onSelect={() =>
                                        kind === "picture" ? upload.current?.click() : add(kind)
                                    }
                                >
                                    <Icon size={18} aria-hidden="true" /> {name}
                                </MenuItem>
                            );
                        })}
                    </Menu>
                </EditorToolbar>
            )}
            <Input
                ref={upload}
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp"
                className="hidden"
                aria-label="Choose picture"
                onChange={(event) => {
                    const file = event.target.files?.[0];

                    if (file && editor) {
                        picturePosition.current = editor.state.selection.head;
                        picture.mutate(file);
                    }
                }}
            />
            {picture.isError && (
                <ErrorToast key={picture.submittedAt} title="Couldn’t upload the picture">
                    {picture.error.message}
                </ErrorToast>
            )}
            {visibleLength(chunk.blocks) >= 850 && (
                <span
                    role="status"
                    className={
                        visibleLength(chunk.blocks) > 1000
                            ? "text-sm text-danger"
                            : "text-right text-xs text-muted"
                    }
                >
                    {visibleLength(chunk.blocks) > 1000
                        ? `${visibleLength(chunk.blocks) - 1000} over the limit`
                        : `${1000 - visibleLength(chunk.blocks)} left`}
                </span>
            )}
        </Stack>
    );
}
