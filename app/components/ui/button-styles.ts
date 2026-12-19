import { cva } from "class-variance-authority";

export const buttonStyles = cva(
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-button px-4 text-sm font-semibold transition-[color,background-color,border-color,scale] motion-safe:enabled:active:scale-[0.96] disabled:opacity-50 desktop:min-h-9",
    {
        variants: {
            variant: {
                primary: "bg-ink text-on-ink hover:opacity-90",
                secondary: "border border-line-strong bg-card text-content hover:bg-soft",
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
