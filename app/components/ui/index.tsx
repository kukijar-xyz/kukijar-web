import { X } from "lucide-react";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import {
  AlertDialog as A,
  Dialog as D,
  DropdownMenu as M,
  RadioGroup,
  Tooltip as T,
  Tabs as TabsPrimitive,
  Toast as ToastPrimitive,
} from "radix-ui";
import { useState, type ComponentProps, type ReactNode } from "react";
import { Link } from "react-router";
import { cn } from "./cn";
import { Button } from "./button";
import { Row } from "./row";

export { cn } from "./cn";
export { Button } from "./button";
export { LinkButton } from "./link-button";
export { TextLink } from "./text-link";
export { Stack } from "./stack";
export { Row } from "./row";
export { Card } from "./card";
export { Heading } from "./heading";
export { Text } from "./text";
export { Chip } from "./chip";
export { Field } from "./field";
export { Input } from "./input";
export { Textarea } from "./textarea";
export { Select } from "./select";
export { Checkbox } from "./checkbox";
export { Switch } from "./switch";
export { Avatar } from "./avatar";
export { contrastInk } from "./colors";

export function Status({
  children,
  error,
}: {
  children?: ReactNode;
  error?: boolean;
}) {
  return (
    <AnimatePresence initial={false}>
      {children && (
        <m.p
          key={error ? "error" : "status"}
          role={error ? "alert" : "status"}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className={cn("text-sm", error ? "text-danger" : "text-success")}
        >
          {children}
        </m.p>
      )}
    </AnimatePresence>
  );
}
const overlay = "fixed inset-0 z-40 bg-(--bg-sheet-overlay)";
const dialog =
  "fixed inset-x-4 top-1/2 z-50 mx-auto max-h-[85dvh] max-w-lg -translate-y-1/2 overflow-auto rounded-card border border-line bg-card p-6 shadow-xl";
export function Dialog({
  className,
  title,
  description,
  trigger,
  children,
  sheet = false,
  open: controlledOpen,
  onOpenChange,
}: {
  className?: string;
  title: string;
  description?: ReactNode;
  trigger?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
  sheet?: boolean;
}) {
  const [localOpen, setLocalOpen] = useState(false);
  const open = controlledOpen ?? localOpen;
  const setOpen = onOpenChange ?? setLocalOpen;
  return (
    <D.Root open={open} onOpenChange={setOpen}>
      {trigger && <D.Trigger asChild>{trigger}</D.Trigger>}
      <AnimatePresence>
        {open && (
          <D.Portal forceMount>
            <D.Overlay forceMount asChild>
              <m.div
                className={overlay}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              />
            </D.Overlay>
            <D.Content forceMount asChild>
              <m.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className={cn(
                  dialog,
                  sheet &&
                    "max-desktop:inset-x-0 max-desktop:top-auto max-desktop:bottom-0 max-desktop:translate-y-0 max-desktop:rounded-b-none",
                  className,
                )}
              >
                <Row className="mb-4 justify-between">
                  <D.Title className="text-xl font-bold">{title}</D.Title>
                  <D.Close asChild>
                    <Button size="icon" variant="ghost" aria-label="Close">
                      <X size={20} />
                    </Button>
                  </D.Close>
                </Row>
                <D.Description
                  className={
                    description ? "mb-4 text-sm text-muted" : "sr-only"
                  }
                >
                  {description || title}
                </D.Description>
                {children}
              </m.div>
            </D.Content>
          </D.Portal>
        )}
      </AnimatePresence>
    </D.Root>
  );
}
export function Confirm({
  cancel = "Cancel",
  title,
  description,
  trigger,
  children,
}: {
  cancel?: string;
  title: string;
  description: ReactNode;
  trigger: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <A.Root open={open} onOpenChange={setOpen}>
      <A.Trigger asChild>{trigger}</A.Trigger>
      <AnimatePresence>
        {open && (
          <A.Portal forceMount>
            <A.Overlay forceMount asChild>
              <m.div
                className="fixed inset-0 z-40 bg-(--bg-overlay)"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              />
            </A.Overlay>
            <A.Content forceMount asChild>
              <m.div
                className="confirm-panel"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
              >
                <A.Title>{title}</A.Title>
                <A.Description>{description}</A.Description>
                <div className="confirm-actions">
                  <A.Cancel asChild>
                    <Button>{cancel}</Button>
                  </A.Cancel>
                  {children}
                </div>
              </m.div>
            </A.Content>
          </A.Portal>
        )}
      </AnimatePresence>
    </A.Root>
  );
}
export function Menu({
  trigger,
  children,
  className,
  ...contentProps
}: Pick<
  ComponentProps<typeof M.Content>,
  "align" | "sideOffset" | "collisionPadding" | "onCloseAutoFocus" | "className"
> & {
  trigger: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <M.Root open={open} onOpenChange={setOpen}>
      <M.Trigger asChild>{trigger}</M.Trigger>
      <AnimatePresence>
        {open && (
          <M.Portal forceMount>
            <M.Content forceMount asChild sideOffset={6} {...contentProps}>
              <m.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                style={{
                  transformOrigin:
                    "var(--radix-dropdown-menu-content-transform-origin)",
                }}
                className={cn(
                  "z-50 min-w-44 rounded-card border border-line bg-card p-2 shadow-lg",
                  className,
                )}
              >
                {children}
              </m.div>
            </M.Content>
          </M.Portal>
        )}
      </AnimatePresence>
    </M.Root>
  );
}
export function MenuItem({
  children,
  onSelect,
}: {
  children: ReactNode;
  onSelect?: () => void;
}) {
  return (
    <M.Item
      onSelect={onSelect}
      className="flex min-h-11 cursor-pointer items-center rounded-button px-3 text-sm outline-none focus:bg-soft"
    >
      {children}
    </M.Item>
  );
}
export function Tooltip({
  children,
  label,
}: {
  children: ReactNode;
  label: string;
}) {
  return (
    <T.Provider delayDuration={200}>
      <T.Root>
        <T.Trigger asChild>{children}</T.Trigger>
        <T.Portal>
          <T.Content
            sideOffset={6}
            className="z-50 max-w-xs rounded-button bg-ink p-3 text-sm text-on-ink"
          >
            {label}
          </T.Content>
        </T.Portal>
      </T.Root>
    </T.Provider>
  );
}
export function Tabs({
  items,
  value,
}: {
  items: { label: string; to: string; value: string }[];
  value: string;
}) {
  return (
    <nav
      aria-label="Page sections"
      className="flex min-h-13 gap-5 overflow-x-auto border-b border-line"
    >
      {items.map((x) => (
        <Link
          key={x.value}
          to={x.to}
          aria-current={x.value === value ? "page" : undefined}
          className={cn(
            "flex shrink-0 items-center border-b-3 px-1 text-sm font-semibold",
            x.value === value
              ? "border-ink text-ink"
              : "border-transparent text-secondary",
          )}
        >
          {x.label}
        </Link>
      ))}
    </nav>
  );
}
export const InteractiveTabs = TabsPrimitive;
export const RadioCards = RadioGroup;
export const Toast = ToastPrimitive;
