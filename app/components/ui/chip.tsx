import type { ComponentProps } from "react";
import { cn } from "./cn";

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
