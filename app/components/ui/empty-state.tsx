import type { LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "./cn";

export function EmptyState({
    icon: Icon,
    title,
    children,
    className,
    ...props
}: {
    icon: LucideIcon;
    title: string;
} & ComponentProps<"section">) {
    return (
        <section
            {...props}
            className={cn(
                "empty-state flex min-w-0 flex-col items-center gap-2 rounded-card border border-dashed border-line-dashed bg-subtle px-4 py-7 text-center text-sm leading-normal wrap-anywhere text-body desktop:gap-2.5 desktop:px-6 desktop:py-10",
                className,
            )}
        >
            <Icon
                className="box-content rounded-full bg-soft p-3 text-secondary"
                size={24}
                strokeWidth={1.8}
                aria-hidden
            />
            <h2 className="mt-1 text-subtitle leading-title font-bold text-ink desktop:text-lg desktop:leading-title">
                {title}
            </h2>
            {children}
        </section>
    );
}
