import { cva, type VariantProps } from "class-variance-authority";
import { clsx, type ClassValue } from "clsx";
import { X } from "lucide-react";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import {
  AlertDialog as A,
  Dialog as D,
  Label,
  DropdownMenu as M,
  Popover as P,
  RadioGroup,
  Switch as S,
  Slot,
  Tooltip as T,
  Tabs as TabsPrimitive,
  Toast as ToastPrimitive,
} from "radix-ui";
import {
  forwardRef,
  useId,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { Link, type LinkProps } from "react-router";
import { twMerge } from "tailwind-merge";
import { usePendingForm } from "../form";
import { authorColor } from "./colors";

export const cn = (...values: ClassValue[]) => twMerge(clsx(values));
const button = cva(
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-button px-4 text-sm font-semibold transition-colors disabled:opacity-50 desktop:min-h-9",
  {
    variants: {
      variant: {
        primary: "bg-ink text-on-ink hover:opacity-90",
        secondary:
          "border border-line-strong bg-card text-content hover:bg-soft",
        ghost: "text-secondary hover:bg-soft",
        danger: "bg-danger-fill text-white",
      },
      size: {
        default: "",
        small: "px-3 text-xs",
        large: "min-h-12 rounded-full px-6 text-base",
        icon: "size-11 p-0",
      },
    },
    defaultVariants: { variant: "secondary", size: "default" },
  },
);
type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof button> & { asChild?: boolean };
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button({ asChild, variant, size, className, ...props }, ref) {
    const pending = usePendingForm();
    const C = asChild ? Slot.Root : "button";
    return (
      <C
        ref={ref}
        className={cn(button({ variant, size }), className)}
        {...props}
        disabled={props.disabled || (pending && props.type !== "button")}
      />
    );
  },
);
export function LinkButton({
  variant,
  size,
  className,
  ...props
}: LinkProps & VariantProps<typeof button>) {
  return (
    <Link {...props} className={cn(button({ variant, size }), className)} />
  );
}
export function TextLink({ className, ...props }: LinkProps) {
  return (
    <Link
      {...props}
      className={cn("underline hover:text-secondary", className)}
    />
  );
}
export function Stack({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("flex flex-col gap-4", className)} />;
}
export function Row({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      {...props}
      className={cn("flex flex-wrap items-center gap-3", className)}
    />
  );
}
export function Card({ className, ...props }: ComponentProps<"section">) {
  return (
    <section
      {...props}
      className={cn("rounded-card border border-line bg-card p-5", className)}
    />
  );
}
export function Heading({
  level = 1,
  className,
  ...props
}: ComponentProps<"h1"> & { level?: 1 | 2 | 3 }) {
  const C = level === 1 ? "h1" : level === 2 ? "h2" : "h3";
  return (
    <C
      {...props}
      className={cn(
        level === 1
          ? "text-2xl font-bold tracking-tight"
          : "text-lg font-semibold tracking-tight",
        className,
      )}
    />
  );
}
export function Text({
  muted,
  className,
  ...props
}: ComponentProps<"p"> & { muted?: boolean }) {
  return (
    <p
      {...props}
      className={cn(muted ? "text-sm text-muted" : "text-body", className)}
    />
  );
}
export function Chip({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      {...props}
      className={cn(
        "inline-flex items-center gap-1 rounded-chip bg-soft px-2 py-1 text-xs text-secondary",
        className,
      )}
    />
  );
}
export function Field({
  label,
  help,
  error,
  children,
  id,
}: {
  label: ReactNode;
  help?: ReactNode;
  error?: string;
  children: ReactNode;
  id: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label.Root htmlFor={id} className="text-sm font-semibold">
        {label}
      </Label.Root>
      {children}
      {help && (
        <p id={id + "-help"} className="text-sm text-muted">
          {help}
        </p>
      )}
      {error && (
        <p id={id + "-error"} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
const input =
  "min-h-11 w-full rounded-input border border-line-strong bg-card px-3 py-2 text-base text-content placeholder:text-muted";
export const Input = forwardRef<HTMLInputElement, ComponentProps<"input">>(
  function Input({ className, ...props }, ref) {
    return <input {...props} ref={ref} className={cn(input, className)} />;
  },
);
export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea {...props} className={cn(input, "min-h-28", className)} />;
}
export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select {...props} className={cn(input, className)} />;
}
export function Checkbox({
  label,
  ...props
}: ComponentProps<"input"> & { label: string }) {
  const id = useId();
  return (
    <label htmlFor={id} className="flex min-h-11 items-center gap-3 text-sm">
      <input {...props} id={id} type="checkbox" className="size-5 accent-ink" />
      {label}
    </label>
  );
}
export function Switch({
  label,
  name,
  defaultChecked,
}: {
  label: string;
  name: string;
  defaultChecked?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex min-h-11 items-center justify-between gap-4">
      <Label.Root htmlFor={id}>{label}</Label.Root>
      <S.Root
        id={id}
        name={name}
        defaultChecked={defaultChecked}
        className="h-7 w-12 rounded-full bg-line-strong data-[state=checked]:bg-ink"
      >
        <S.Thumb className="block size-5 translate-x-1 rounded-full bg-card transition-transform data-[state=checked]:translate-x-7" />
      </S.Root>
      <noscript>
        <input
          type="checkbox"
          name={name}
          defaultChecked={defaultChecked}
          aria-label={label}
        />
      </noscript>
    </div>
  );
}
export function Avatar({
  person,
  size = "default",
  tint = false,
}: {
  person?: {
    name?: string;
    handle?: string;
    color?: string;
    photo_url?: string | null;
  };
  size?: "small" | "default" | "profile" | "tile";
  tint?: boolean;
}) {
  const words = (person?.name || person?.handle || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2);
  const initials =
    words.length === 1
      ? Array.from(words[0]).slice(0, 2).join("")
      : words.map((x) => Array.from(x)[0]).join("");
  const color = authorColor(person?.color);
  return (
    <span
      style={
        tint
          ? ({
              "--avatar-color": color,
              "--avatar-ink": contrastInk(color!),
            } as React.CSSProperties)
          : { backgroundColor: color, color: contrastInk(color!) }
      }
      data-color={color?.toLowerCase()}
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden font-bold",
        tint && "avatar-tint",
        size === "tile"
          ? "avatar-tile"
          : size === "profile"
            ? "size-18 rounded-2xl text-2xl desktop:size-22"
            : size === "small"
              ? "size-7 rounded-full text-xs"
              : "avatar-post",
      )}
    >
      {person?.photo_url ? (
        <img src={person.photo_url} alt="" className="size-full object-cover" />
      ) : (
        initials.toUpperCase()
      )}
    </span>
  );
}
function contrastInk(hex: string) {
  const rgb = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const l = rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
  return (l + 0.05) / 0.05 > 1.05 / (l + 0.05) ? "#000000" : "#ffffff";
}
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
const overlay = "fixed inset-0 z-40 bg-black/50";
const dialog =
  "fixed inset-x-4 top-1/2 z-50 mx-auto max-h-[85dvh] max-w-lg -translate-y-1/2 overflow-auto rounded-card border border-line bg-card p-6 shadow-xl";
export function Dialog({
  title,
  description,
  trigger,
  children,
  sheet = false,
  open: controlledOpen,
  onOpenChange,
}: {
  title: string;
  description?: string;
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
  title,
  description,
  trigger,
  children,
}: {
  title: string;
  description: string;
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
                className={overlay}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              />
            </A.Overlay>
            <A.Content forceMount asChild>
              <m.div
                className={dialog}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
              >
                <A.Title className="text-xl font-bold">{title}</A.Title>
                <A.Description className="my-4 text-body">
                  {description}
                </A.Description>
                <Row className="justify-end">
                  <A.Cancel asChild>
                    <Button>Cancel</Button>
                  </A.Cancel>
                  {children}
                </Row>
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
}: {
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
            <M.Content forceMount asChild sideOffset={6}>
              <m.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                style={{
                  transformOrigin:
                    "var(--radix-dropdown-menu-content-transform-origin)",
                }}
                className="z-50 min-w-44 rounded-card border border-line bg-card p-2 shadow-lg"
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
export function Popover({
  trigger,
  children,
  label,
}: {
  trigger: ReactNode;
  children: ReactNode;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <P.Root open={open} onOpenChange={setOpen}>
      <P.Trigger asChild>{trigger}</P.Trigger>
      <AnimatePresence>
        {open && (
          <P.Portal forceMount>
            <P.Content forceMount asChild aria-label={label} sideOffset={8}>
              <m.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                style={{
                  transformOrigin:
                    "var(--radix-popover-content-transform-origin)",
                }}
                className="z-50 w-72 rounded-card border border-line bg-card p-4 shadow-lg"
              >
                {children}
                <P.Close asChild>
                  <Button className="mt-3">Done</Button>
                </P.Close>
              </m.div>
            </P.Content>
          </P.Portal>
        )}
      </AnimatePresence>
    </P.Root>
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
