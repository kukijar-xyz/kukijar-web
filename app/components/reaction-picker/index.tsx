import { useViewer } from "../../context";
import { capture } from "../../analytics";
import type { Schema } from "../../api/types";
import { authorProperties } from "../../api/event-context";
import { useMutation } from "@tanstack/react-query";
import { useReducedMotion } from "motion/react";
import { DropdownMenu } from "radix-ui";
import { useRef, useState } from "react";
import { useRevalidator } from "react-router";
import { client } from "../../api/client";
import { Button, ErrorToast } from "../ui";
import { ReactionIcon } from "./reaction-icon";
import { ReactionOption } from "./reaction-option";
import { reactions, type Kind } from "./reactions";
import { SlopReason } from "./slop-reason";

export function ReactionPicker({
    id,
    author,
    mine,
}: {
    id: string;
    mine?: string | null;
    author?: Schema<"Person">;
}) {
    const me = useViewer();
    const reduced = useReducedMotion();
    const [reason, setReason] = useState<string | null>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const revalidator = useRevalidator();
    const params = { path: { id } };

    const react = useMutation({
        mutationFn: async (kind: Kind) =>
            client.PUT("/api/v1/posts/{id}/reaction", {
                params,
                body: { kind, reason: kind === "slop" ? reason?.trim() || "" : "" },
            }),
        onSuccess: async (_, kind) => {
            const properties = {
                ...authorProperties(author),
                kuki_id: id,
                kind,
                reactor_trust_bucket: me?.standing?.trust,
            };

            capture("reaction_added", properties);

            if (kind === "slop") {
                capture("slop_flagged", properties);
            }

            setReason(null);
            await revalidator.revalidate();
        },
    });

    const remove = useMutation({
        mutationFn: async () => client.DELETE("/api/v1/posts/{id}/reaction", { params }),
        onSuccess: async () => {
            capture("reaction_removed", { kuki_id: id });
            await revalidator.revalidate();
        },
    });

    const pending = react.isPending || remove.isPending;

    let selected;

    if (remove.isPending) {
        selected = null;
    } else if (react.isPending) {
        selected = react.variables;
    } else {
        selected = mine;
    }

    const current = reactions.find((kind) => kind.id === selected);

    function select(kind: Kind) {
        react.reset();
        remove.reset();

        if (kind === mine) {
            setReason(null);
            remove.mutate();

            return;
        }

        if (kind === "slop") {
            setReason("");

            return;
        }

        setReason(null);
        react.mutate(kind);
    }

    return (
        <>
            <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild>
                    <Button
                        ref={trigger}
                        type="button"
                        variant="ghost"
                        aria-busy={pending}
                        disabled={pending}
                        className="reaction-toggle"
                        data-kind={current?.id}
                        aria-label={
                            current
                                ? "Your reaction: " + current.label + ". Change reaction"
                                : "React"
                        }
                    >
                        <ReactionIcon
                            reaction={current}
                            animate={!reduced && !react.isError && react.variables === current?.id}
                        />
                    </Button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                    <DropdownMenu.Content
                        className="reaction-tray z-50 flex max-w-[calc(100vw-16px)] items-center gap-0.5 rounded-[22px] border border-line bg-card px-2.5 py-1 desktop:items-end desktop:py-2"
                        side="top"
                        align="start"
                        sideOffset={current ? 8 : 14}
                        collisionPadding={8}
                        loop
                        onCloseAutoFocus={(event) => {
                            if (reason !== null) {
                                event.preventDefault();
                            }
                        }}
                    >
                        {reactions.map((kind, index) => (
                            <ReactionOption
                                key={kind.id}
                                kind={kind}
                                index={index}
                                mine={kind.id === mine}
                                reduced={!!reduced}
                                onSelect={() => select(kind.id)}
                            />
                        ))}
                    </DropdownMenu.Content>
                </DropdownMenu.Portal>
            </DropdownMenu.Root>
            {reason !== null && (
                <SlopReason
                    reason={reason}
                    pending={pending}
                    onChange={setReason}
                    onSend={() => react.mutate("slop")}
                    onCancel={() => {
                        setReason(null);
                        react.reset();
                        trigger.current?.focus();
                    }}
                />
            )}
            {react.error && (
                <ErrorToast key={react.submittedAt} title="Couldn’t update your reaction">
                    {react.error.message}
                </ErrorToast>
            )}
            {remove.error && (
                <ErrorToast key={remove.submittedAt} title="Couldn’t update your reaction">
                    {remove.error.message}
                </ErrorToast>
            )}
        </>
    );
}
