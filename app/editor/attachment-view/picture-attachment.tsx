import { Check, X } from "lucide-react";
import { Popover } from "radix-ui";
import { useContext, useState } from "react";
import { ErrorToast } from "@components/ui";
import type { Block } from "@editor/content";
import { ImageContext } from "./image-context";

export function PictureAttachment({
    block,
    onChange,
    onRemove,
}: {
    block: Block;
    onChange: (patch: Partial<Block>) => void;
    onRemove: () => void;
}) {
    const images = useContext(ImageContext);
    const url = images[block.image_id || ""];
    const [failed, setFailed] = useState(false);

    return (
        <div className="editor-picture relative min-h-10 w-fit max-w-full min-w-22">
            {url && !failed ? (
                <img
                    className="max-h-45 w-auto max-w-full rounded-lg desktop:max-h-50"
                    loading="lazy"
                    src={url}
                    alt={block.alt || ""}
                    onError={() => setFailed(true)}
                />
            ) : (
                <ErrorToast title="Couldn’t preview the picture">
                    The saved picture is preserved.
                </ErrorToast>
            )}
            <button
                type="button"
                className="top-1.5 right-1.5 rounded-full"
                aria-label="Remove picture"
                onClick={onRemove}
            >
                <X size={12} />
            </button>
            <Popover.Root>
                <Popover.Trigger
                    className="bottom-1.5 left-1.5 rounded-md px-2"
                    aria-label={block.alt ? "Edit alt text" : "Add alt text"}
                >
                    {block.alt && <Check size={11} strokeWidth={3} />} ALT
                </Popover.Trigger>
                <Popover.Portal>
                    <Popover.Content
                        className="z-60 w-75 max-w-[calc(100vw-24px)] rounded-input border border-line bg-card shadow-[0_8px_24px_rgb(var(--shade)/14%)] desktop:w-70"
                        aria-label="Picture description"
                        align="start"
                        alignOffset={-6}
                        sideOffset={6}
                        collisionPadding={12}
                    >
                        <form
                            className="flex items-center pr-0.5 pl-2.5 desktop:gap-0.5 desktop:py-1 desktop:pr-1"
                            onSubmit={(event) => {
                                event.preventDefault();
                                event.stopPropagation();
                            }}
                        >
                            <input
                                className="min-w-0 flex-1 text-base leading-ui desktop:text-sm desktop:leading-ui"
                                aria-label="Describe the picture"
                                placeholder="Describe the picture"
                                maxLength={300}
                                value={block.alt || ""}
                                onChange={(event) => onChange({ alt: event.target.value })}
                            />
                            <Popover.Close
                                className="h-11 px-2.5 text-sm leading-ui font-semibold desktop:h-7 desktop:px-2 desktop:text-caption"
                                type="submit"
                            >
                                Done
                            </Popover.Close>
                        </form>
                    </Popover.Content>
                </Popover.Portal>
            </Popover.Root>
        </div>
    );
}
