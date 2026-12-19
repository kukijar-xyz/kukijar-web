import { useIsMutating } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, X } from "lucide-react";
import { useRef, useState, type Dispatch, type SetStateAction } from "react";
import { Button, cn } from "../components/ui";
import { ImageContext } from "./attachment-view/image-context";
import { ChunkEditor } from "./chunk-editor";
import type { Chunk } from "./content";
import type { DraftSnapshot } from "./use-draft";

export function useUploading(snapshot: DraftSnapshot) {
    return (
        useIsMutating({
            mutationKey: ["composer-picture"],
            predicate: (mutation) =>
                snapshot.content.chunks.some(
                    (chunk) => chunk.id === mutation.options.mutationKey?.[1],
                ),
        }) > 0
    );
}

export function ComposerFields({
    images,
    setImages,
    snapshot,
    setSnapshot,
    busy,
}: {
    images: Record<string, string>;
    setImages: Dispatch<SetStateAction<Record<string, string>>>;
    snapshot: DraftSnapshot;
    setSnapshot: Dispatch<SetStateAction<DraftSnapshot>>;
    busy: boolean;
}) {
    const content = snapshot.content;
    const editorArea = useRef<HTMLDivElement>(null);
    const newChunk = useRef<string | null>(null);
    const [activeChunk, setActiveChunk] = useState(content.chunks[0]?.id);

    const updateChunks = (chunks: Chunk[]) =>
        setSnapshot({ ...snapshot, content: { ...content, chunks } });

    function move(index: number, direction: number) {
        const chunks = [...content.chunks];

        [chunks[index], chunks[index + direction]] = [chunks[index + direction], chunks[index]];
        updateChunks(chunks);
    }

    return (
        <>
            <div className="px-4 pt-1.5 desktop:px-5 desktop:pt-5">
                <textarea
                    aria-label="Title"
                    placeholder="Title"
                    rows={1}
                    className="composer-title block field-sizing-content w-full resize-none overflow-hidden border-0 bg-transparent p-0 text-2xl leading-tight font-bold tracking-heading text-content desktop:text-title"
                    value={content.title || ""}
                    onChange={(event) => {
                        const title = Array.from(event.target.value.replace(/[\r\n]+/g, " "))
                            .slice(0, 100)
                            .join("");

                        setSnapshot({ ...snapshot, content: { ...content, title } });
                    }}
                    onKeyDown={(event) => {
                        if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                            event.preventDefault();

                            editorArea.current
                                ?.querySelector<HTMLElement>('[contenteditable="true"]')
                                ?.focus();
                        }
                    }}
                />
                {Array.from(content.title || "").length >= 80 && (
                    <span className="block text-right text-caption text-secondary" role="status">
                        {100 - Array.from(content.title || "").length} left
                    </span>
                )}
            </div>
            <div
                ref={editorArea}
                className={cn(
                    "composer-chunks flex flex-col gap-3 px-4 pt-3 desktop:px-5 desktop:pt-2 desktop:pb-5",
                    content.chunks.length > 1 &&
                        "composer-multiple gap-6 pt-4 desktop:gap-6.5 desktop:pt-3",
                )}
            >
                <ImageContext.Provider value={images}>
                    {content.chunks.map((chunk, index) => (
                        <section
                            key={chunk.id}
                            aria-label={`Chunk ${index + 1}`}
                            className="composer-chunk min-w-0 pt-1 pb-2 desktop:pb-2.5"
                            data-active={activeChunk === chunk.id}
                            data-empty={!chunk.blocks.length}
                            onPointerDown={() => setActiveChunk(chunk.id)}
                            onFocusCapture={() => setActiveChunk(chunk.id)}
                        >
                            <ChunkEditor
                                chunk={chunk}
                                focusOnCreate={chunk.id === newChunk.current}
                                active={activeChunk === chunk.id}
                                disabled={busy}
                                onChange={(blocks) =>
                                    setSnapshot((current) => ({
                                        ...current,
                                        content: {
                                            ...current.content,
                                            chunks: current.content.chunks.map((item) => {
                                                if (item.id === chunk.id) {
                                                    return { ...item, blocks };
                                                }

                                                return item;
                                            }),
                                        },
                                    }))
                                }
                                onImage={(id, url) =>
                                    setImages((current) => ({ ...current, [id]: url }))
                                }
                            />
                            {content.chunks.length > 1 && activeChunk === chunk.id && (
                                <div className="composer-chunk-controls flex justify-end desktop:col-start-2 desktop:row-start-2">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        aria-label={`Move chunk ${index + 1} up`}
                                        disabled={index === 0}
                                        onClick={() => move(index, -1)}
                                    >
                                        <ArrowUp size={16} />
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        aria-label={`Move chunk ${index + 1} down`}
                                        disabled={index === content.chunks.length - 1}
                                        onClick={() => move(index, 1)}
                                    >
                                        <ArrowDown size={16} />
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        aria-label={`Remove chunk ${index + 1}`}
                                        onClick={() => {
                                            const remaining = content.chunks.filter(
                                                (item) => item.id !== chunk.id,
                                            );

                                            setActiveChunk(
                                                (remaining[index] ?? remaining[index - 1]).id,
                                            );

                                            updateChunks(remaining);
                                        }}
                                    >
                                        <X size={16} />
                                    </Button>
                                </div>
                            )}
                        </section>
                    ))}
                </ImageContext.Provider>
                <Button
                    type="button"
                    variant="ghost"
                    className="h-12 rounded-tile border border-dashed border-line-heavy text-sm text-body"
                    disabled={content.chunks.length >= 10}
                    onClick={() => {
                        const chunk = { id: crypto.randomUUID(), blocks: [] };

                        newChunk.current = chunk.id;
                        updateChunks([...content.chunks, chunk]);
                        setActiveChunk(chunk.id);
                    }}
                >
                    <img src="/static/img/kuki.svg" width="24" height="24" alt="" />
                    Add another chunk
                </Button>
            </div>
        </>
    );
}
