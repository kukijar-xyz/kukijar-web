import { MoreHorizontal } from "lucide-react";
import { DropdownMenu as M } from "radix-ui";
import { useRef, useState } from "react";
import { capture } from "@app/analytics";
import { ErrorToast, Menu } from "@components/ui";
import type { Comment } from "./threads";

export type Mode = "read" | "edit" | "ask";

export function CommentMenu({
    comment,
    onMode,
}: {
    comment: Comment;
    onMode: (mode: Mode) => void;
}) {
    const [copyFailure, setCopyFailure] = useState(0);
    // The editor or the confirm takes focus, not the menu button.
    const next = useRef<Mode | null>(null);
    const actions = comment.actions ?? [];

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(
                location.origin + location.pathname + "?comment=" + comment.id,
            );

            capture("comment_link_copied", { comment_id: comment.id });
        } catch {
            setCopyFailure((count) => count + 1);
        }
    };

    const open = (mode: Mode) => {
        next.current = mode;
        onMode(mode);
    };

    return (
        <>
            <Menu
                className="comment-menu"
                align="end"
                sideOffset={4}
                collisionPadding={8}
                onCloseAutoFocus={(event) => {
                    if (next.current) {
                        event.preventDefault();
                        next.current = null;
                    }
                }}
                trigger={
                    <button
                        type="button"
                        className="comment-more"
                        aria-label={"More options for " + comment.author?.name + "’s comment"}
                    >
                        <MoreHorizontal size={18} aria-hidden="true" />
                    </button>
                }
            >
                <Item onSelect={copy}>Copy link</Item>
                {actions.includes("edit") && <Item onSelect={() => open("edit")}>Edit</Item>}
                {actions.includes("delete") && (
                    <Item danger onSelect={() => open("ask")}>
                        Delete
                    </Item>
                )}
                {actions.includes("remove") && !actions.includes("delete") && (
                    <Item danger onSelect={() => open("ask")}>
                        Remove from my kuki
                    </Item>
                )}
                <Item>Cancel</Item>
            </Menu>
            {copyFailure > 0 && <ErrorToast key={copyFailure} title="Couldn’t copy the link" />}
        </>
    );
}

function Item({
    children,
    danger,
    onSelect,
}: {
    children: string;
    danger?: boolean;
    onSelect?: () => void;
}) {
    return (
        <M.Item onSelect={onSelect} data-danger={danger || undefined}>
            {children}
        </M.Item>
    );
}
