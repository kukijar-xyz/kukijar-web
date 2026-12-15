import { useMutation } from "@tanstack/react-query";
import { Smile, X } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useRef, useState } from "react";
import { useRevalidator } from "react-router";
import { client } from "../api/client";
import { Button, Input, Status } from "./ui";

const reactions = [
  { id: "sweet", emoji: "🍪", label: "Sweet" },
  { id: "insight", emoji: "💡", label: "Insightful" },
  { id: "dope", emoji: "🔥", label: "Dope" },
  { id: "curious", emoji: "👀", label: "Interesting" },
  { id: "learned", emoji: "🧠", label: "Learned this" },
  { id: "slop", emoji: "🗑️", label: "Slop" },
] as const;
type Kind = (typeof reactions)[number]["id"];

export function ReactionPicker({
  id,
  mine,
}: {
  id: string;
  mine?: string | null;
}) {
  const current = reactions.find((kind) => kind.id === mine);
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
    onSuccess: async () => {
      setReason(null);
      await revalidator.revalidate();
    },
  });
  const remove = useMutation({
    mutationFn: async () =>
      client.DELETE("/api/v1/posts/{id}/reaction", { params }),
    onSuccess: async () => {
      await revalidator.revalidate();
    },
  });
  const pending = react.isPending || remove.isPending;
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
            {pending ? (
              "Saving…"
            ) : current ? (
              current.emoji
            ) : (
              <>
                <Smile size={16} />
                React
              </>
            )}
          </Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            className="reaction-tray"
            side="top"
            align="start"
            sideOffset={8}
            collisionPadding={8}
            loop
            onCloseAutoFocus={(event) => {
              if (reason !== null) {
                event.preventDefault();
              }
            }}
          >
            {reactions.map((kind) => (
              <DropdownMenu.Item
                key={kind.id}
                aria-label={kind.label}
                data-kind={kind.id}
                data-selected={kind.id === mine}
                onSelect={() => {
                  react.reset();
                  remove.reset();
                  if (kind.id === mine) {
                    setReason(null);
                    remove.mutate();
                    return;
                  }
                  if (kind.id === "slop") {
                    setReason("");
                    return;
                  }
                  setReason(null);
                  react.mutate(kind.id);
                }}
              >
                <span>{kind.emoji}</span>
                <small>{kind.label}</small>
              </DropdownMenu.Item>
            ))}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      {reason !== null && (
        <form
          className="reaction-reason"
          onSubmit={(event) => {
            event.preventDefault();
            if (reason.trim() && !pending) {
              react.mutate("slop");
            }
          }}
        >
          <label>
            Why is this slop?
            <Input
              autoFocus
              required
              disabled={pending}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Required. Only the author and moderators see it."
            />
          </label>
          <Button type="submit" disabled={!reason.trim() || pending}>
            Send
          </Button>
          <Button
            type="button"
            disabled={pending}
            aria-label="Cancel reaction"
            onClick={() => {
              setReason(null);
              react.reset();
              trigger.current?.focus();
            }}
          >
            <X size={16} />
          </Button>
        </form>
      )}
      <Status error={react.isError || remove.isError}>
        {react.error?.message ||
          remove.error?.message ||
          (react.isPaused || remove.isPaused
            ? "You’re offline. Waiting for a connection…"
            : null)}
      </Status>
    </>
  );
}
