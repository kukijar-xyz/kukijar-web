import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { ImageContext } from "@editor/attachment-view/image-context";
import { ChunkEditor } from "@editor/chunk-editor";
import type { Block, Chunk } from "@editor/content";
import { visibleLength } from "@editor/converter";
import type { Tool } from "@editor/toolbar/format-tools";
import { ErrorToast } from "@components/ui";

// A comment counts once it says more than the @name a reply starts with.
export function hasWords(blocks: Block[]) {
    return blocks.some(
        (block) =>
            block.type !== "text" ||
            (block.md || "")
                .replace(/^\s*@[\w.]+/, "")
                .replace(/\\/g, "")
                .trim(),
    );
}

export function CommentBox({
    initial = [],
    images: initialImages = {},
    tools,
    label,
    placeholder,
    submit,
    open,
    focus = false,
    onOpen,
    onCancel,
    save,
}: {
    initial?: Block[];
    images?: Record<string, string>;
    tools: Tool[];
    label: string;
    placeholder?: string;
    // Comment, Reply or Save.
    submit: string;
    open: boolean;
    focus?: boolean;
    onOpen?: () => void;
    onCancel: () => void;
    save: (content: Chunk) => Promise<unknown>;
}) {
    const [chunk, setChunk] = useState<Chunk>(() => ({ id: crypto.randomUUID(), blocks: initial }));
    const [images, setImages] = useState(initialImages);

    const send = useMutation({
        mutationFn: save,
        onSuccess: () => setChunk({ id: crypto.randomUUID(), blocks: [] }),
    });

    const picture = chunk.blocks.some((block) => block.type === "picture");
    const off = !hasWords(chunk.blocks) || visibleLength(chunk.blocks) > 1000 || send.isPending;

    return (
        <div
            className="comment-box"
            data-open={open}
            data-empty={!chunk.blocks.length}
            onFocusCapture={onOpen}
        >
            <ImageContext.Provider value={images}>
                <ChunkEditor
                    chunk={chunk}
                    focusOnCreate={focus}
                    active={open}
                    disabled={send.isPending}
                    onChange={(blocks) => setChunk((current) => ({ ...current, blocks }))}
                    onImage={(id, url) => setImages((current) => ({ ...current, [id]: url }))}
                    // One picture a comment.
                    kinds={picture ? ["code", "formula"] : ["code", "picture", "formula"]}
                    addLabel={
                        picture ? "Add code or a formula" : "Add code, a picture or a formula"
                    }
                    tools={tools}
                    label={label}
                    placeholder={placeholder}
                    actions={
                        <div className="comment-box-actions">
                            <button
                                type="button"
                                onClick={() => {
                                    setChunk({ id: crypto.randomUUID(), blocks: [] });
                                    onCancel();
                                }}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={off}
                                aria-busy={send.isPending}
                                onClick={() => send.mutate(chunk)}
                            >
                                {submit}
                            </button>
                        </div>
                    }
                />
            </ImageContext.Provider>
            {send.error && (
                <ErrorToast
                    key={send.submittedAt}
                    title={
                        submit === "Save"
                            ? "Couldn’t save your comment"
                            : "Couldn’t post your comment"
                    }
                >
                    {send.error.message}
                </ErrorToast>
            )}
        </div>
    );
}
