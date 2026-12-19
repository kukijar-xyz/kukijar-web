import type { VariantProps } from "class-variance-authority";
import { buttonStyles } from "./button-styles";
import { LoaderCircle } from "lucide-react";
import { Slot } from "radix-ui";
import { forwardRef, type ComponentProps } from "react";
import { usePendingForm } from "@components/form";
import { cn } from "./cn";

type ButtonProps = ComponentProps<"button"> &
    VariantProps<typeof buttonStyles> & { asChild?: boolean };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
    { asChild, variant, size, className, ...props },
    ref,
) {
    const pending = usePendingForm();
    const submitting = pending && !asChild && props.type === "submit";
    let content = props.children;

    if (submitting) {
        content = (
            <>
                <span className="opacity-0">{props.children}</span>
                <LoaderCircle
                    className="absolute motion-safe:animate-spin"
                    size={18}
                    aria-hidden="true"
                />
            </>
        );
    }

    const Component = asChild ? Slot.Root : "button";

    return (
        <Component
            ref={ref}
            className={cn(buttonStyles({ variant, size }), submitting && "relative", className)}
            aria-busy={submitting || undefined}
            {...props}
            disabled={props.disabled || (pending && props.type !== "button")}
        >
            {content}
        </Component>
    );
});
