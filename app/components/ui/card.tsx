import type { ComponentProps } from "react";
import { cn } from "./cn";

export function Card({ className, ...props }: ComponentProps<"section">) {
    return (
        <section
            {...props}
            className={cn("rounded-card border border-line bg-card p-5", className)}
        />
    );
}
