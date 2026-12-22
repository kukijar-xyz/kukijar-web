import { useMutation } from "@tanstack/react-query";
import { useReducedMotion } from "motion/react";
import { DropdownMenu } from "radix-ui";
import { client } from "@api/client";
import { capture } from "@app/analytics";
import { ReactionOption } from "@components/reaction-picker/reaction-option";
import { reactions } from "@components/reaction-picker/reactions";
import { ErrorToast } from "@components/ui";
import { useComments } from "./context";
import { replaceComment, type Comment } from "./threads";

// Comments take the kinds a kuki does, without Slop.
type Reaction = Exclude<(typeof reactions)[number], { id: "slop" }>;

const kinds = reactions.filter((kind): kind is Reaction => kind.id !== "slop");

export function CommentReaction({ comment }: { comment: Comment }) {
    const { setThreads } = useComments();
    const reduced = useReducedMotion();
    const mine = comment.reactions?.mine;
    const params = { path: { id: comment.id! } };

    const react = useMutation({
        mutationFn: async (kind: Reaction["id"] | null) => {
            const { data } = kind
                ? await client.PUT("/api/v1/comments/{id}/reaction", { params, body: { kind } })
                : await client.DELETE("/api/v1/comments/{id}/reaction", { params });

            return data;
        },
        onSuccess: (data, kind) => {
            if (kind) {
                capture("comment_reacted", { comment_id: comment.id, kind });
            }

            setThreads((current) =>
                replaceComment(current, { ...comment, reactions: data ?? { mine: kind } }),
            );
        },
    });

    const selected = react.isPending ? react.variables : mine;
    const current = kinds.find((kind) => kind.id === selected);

    return (
        <>
            <DropdownMenu.Root>
                <DropdownMenu.Trigger
                    disabled={react.isPending}
                    aria-busy={react.isPending}
                    aria-label={
                        current
                            ? "Your reaction: " + current.label + ". Change it"
                            : "React to " + comment.author?.name + "’s comment"
                    }
                >
                    {current && <span aria-hidden="true">{current.emoji}</span>}
                    {current?.label ?? "React"}
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                    <DropdownMenu.Content
                        // The kuki's tray, so both pickers look and move the same.
                        className="reaction-tray z-50 flex max-w-[calc(100vw-16px)] items-center gap-0.5 rounded-[22px] border border-line bg-card px-2.5 py-1 desktop:items-end desktop:py-2"
                        aria-label="Pick a reaction"
                        side="top"
                        align="start"
                        sideOffset={6}
                        collisionPadding={8}
                        loop
                    >
                        {kinds.map((kind, index) => (
                            <ReactionOption
                                key={kind.id}
                                kind={kind}
                                index={index}
                                mine={kind.id === mine}
                                reduced={!!reduced}
                                onSelect={() => react.mutate(kind.id === mine ? null : kind.id)}
                            />
                        ))}
                    </DropdownMenu.Content>
                </DropdownMenu.Portal>
            </DropdownMenu.Root>
            {react.error && (
                <ErrorToast key={react.submittedAt} title="Couldn’t update your reaction">
                    {react.error.message}
                </ErrorToast>
            )}
        </>
    );
}
