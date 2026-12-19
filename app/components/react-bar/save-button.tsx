import { useMutation } from "@tanstack/react-query";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { Bookmark } from "lucide-react";
import { useRevalidator } from "react-router";
import { capture } from "../../analytics";
import { client } from "../../api/client";
import { authorProperties } from "../../api/event-context";
import type { PostCardData } from "../../api/types";
import { useViewer } from "../../context";
import { Button, ErrorToast, LinkButton } from "../ui";

export function SaveButton({ post }: { post: Pick<PostCardData, "author" | "id" | "saved"> }) {
    const me = useViewer();
    const revalidator = useRevalidator();
    const params = { path: { id: post.id! } };

    const bookmark = useMutation({
        mutationFn: async (save: boolean) => {
            if (save) {
                return client.PUT("/api/v1/posts/{id}/save", {
                    params,
                });
            }

            return client.DELETE("/api/v1/posts/{id}/save", { params });
        },
        onSuccess: async (_, save) => {
            if (save) {
                capture("kuki_saved", {
                    kuki_id: post.id,
                    ...authorProperties(post.author),
                });
            }

            await revalidator.revalidate();
        },
    });

    const saved = bookmark.isPending ? bookmark.variables : !!post.saved;

    if (!me) {
        return (
            <LinkButton
                to="/login"
                variant="ghost"
                className="bookmark-toggle"
                aria-label="Save kuki"
            >
                <Bookmark size={17} />
                Save
            </LinkButton>
        );
    }

    return (
        <>
            <Button
                variant="ghost"
                className="bookmark-toggle"
                aria-label={saved ? "Saved kuki, remove from saved" : "Save kuki"}
                aria-pressed={saved}
                aria-busy={bookmark.isPending}
                disabled={bookmark.isPending}
                onClick={() => bookmark.mutate(!saved)}
            >
                <AnimatePresence initial={false}>
                    <m.span
                        key={String(saved)}
                        className="inline-flex"
                        initial={{ scale: 0.72, rotate: -16, y: 2 }}
                        animate={{ scale: 1, rotate: 0, y: 0 }}
                        transition={{ type: "spring", stiffness: 620, damping: 19 }}
                    >
                        <Bookmark size={17} fill={saved ? "currentColor" : "none"} />
                    </m.span>
                </AnimatePresence>
                {saved ? "Saved" : "Save"}
            </Button>
            {bookmark.error && (
                <ErrorToast
                    key={bookmark.submittedAt}
                    title={
                        bookmark.variables
                            ? "Couldn’t save this kuki"
                            : "Couldn’t remove this kuki from Saved"
                    }
                >
                    {bookmark.error.message}
                </ErrorToast>
            )}
        </>
    );
}
