import { useViewer } from "../routes/app";
import { capture } from "../analytics";
import type { Schema } from "../api/types";
import { authorProperties } from "../api/event-context";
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
    mutationFn: async () =>
      client.DELETE("/api/v1/posts/{id}/reaction", { params }),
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
              <Fragment key={kind.id}>
                {kind.id === "slop" && (
                  <DropdownMenu.Separator className="mx-1 h-7 w-px flex-none bg-line-soft desktop:mb-1.5 desktop:h-11" />
                )}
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
                    className="flex w-11.5 min-w-0 cursor-pointer flex-col items-center gap-1 rounded-tile px-0 max-desktop:h-11 max-desktop:justify-center desktop:pt-1.5 desktop:pb-1 font-sans text-display leading-none font-normal data-highlighted:bg-soft data-highlighted:outline-none desktop:w-16"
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
                    <small className="hidden font-sans text-[11px] leading-ui font-semibold whitespace-nowrap text-secondary desktop:block">
                      {kind.label}
                    </small>
                  </m.div>
                </DropdownMenu.Item>
              </Fragment>
            ))}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      {reason !== null && (
        <form
          className="reaction-reason order-10 flex basis-full items-center gap-2 text-caption"
          onSubmit={(event) => {
            event.preventDefault();
            if (reason.trim() && !pending) {
              react.mutate("slop");
            }
          }}
        >
          <label className="flex flex-1 flex-wrap items-center gap-2">
            Why is this slop?
            <Input
              className="min-w-0 flex-[1_1_220px]"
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
