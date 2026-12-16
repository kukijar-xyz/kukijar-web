import { useMutation } from "@tanstack/react-query";
import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { Smile, X } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { Fragment, useRef, useState } from "react";
import { useRevalidator } from "react-router";
import { client } from "../api/client";
import { Button, Input, Status } from "./ui";

export const reactions = [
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

  let selected;
  if (remove.isPending) {
    selected = null;
  } else if (react.isPending) {
    selected = react.variables;
  } else {
    selected = mine;
  }

  const current = reactions.find((kind) => kind.id === selected);

  function renderReaction() {
    if (current) {
      return (
        <m.span
          key={current.id}
          className="reaction-emoji"
          aria-hidden="true"
          initial={
            reduced || react.isError || react.variables !== current.id
              ? false
              : { scale: 0.45, rotate: -16 }
          }
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 510, damping: 14 }}
        >
          {current.emoji}
        </m.span>
      );
    }

    return (
      <span key="react" className="reaction-empty">
        <Smile size={16} />
        React
      </span>
    );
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
            {renderReaction()}
          </Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            className="reaction-tray"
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
              <Fragment key={kind.id}>
                {kind.id === "slop" && <DropdownMenu.Separator />}
                <DropdownMenu.Item
                  asChild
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
                  <m.div
                    whileHover={reduced ? undefined : "lift"}
                    whileFocus={reduced ? undefined : "lift"}
                    whileTap={reduced ? undefined : "press"}
                  >
                    <m.span
                      aria-hidden="true"
                      initial={
                        reduced ? false : { opacity: 0, scale: 0.65, y: 5 }
                      }
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{
                        type: "spring",
                        stiffness: 480,
                        damping: 20,
                        delay: index * 0.022,
                      }}
                    >
                      <m.span
                        className="reaction-emoji"
                        variants={{
                          lift: {
                            scale: 1.32,
                            y: -5,
                            rotate: index % 2 ? 9 : -9,
                          },
                          press: { scale: 0.86 },
                        }}
                        transition={{
                          type: "spring",
                          stiffness: 520,
                          damping: 18,
                        }}
                      >
                        {kind.emoji}
                      </m.span>
                    </m.span>
                    <small>{kind.label}</small>
                  </m.div>
                </DropdownMenu.Item>
              </Fragment>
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
      <Status
        error={react.isError || remove.isError}
        errorTitle="Couldn’t update your reaction"
      >
        {react.error?.message ||
          remove.error?.message ||
          (react.isPaused || remove.isPaused
            ? "You’re offline. Waiting for a connection…"
            : null)}
      </Status>
    </>
  );
}
