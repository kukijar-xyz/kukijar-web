import type { VariantProps } from "class-variance-authority";
import { buttonStyles } from "./button-styles";
import { Slot } from "radix-ui";
import { forwardRef, type ComponentProps } from "react";
import { usePendingForm } from "../form";
import { cn } from "./cn";

type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonStyles> & { asChild?: boolean };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button({ asChild, variant, size, className, ...props }, ref) {
    const pending = usePendingForm();
    const C = asChild ? Slot.Root : "button";

    return (
      <C
        ref={ref}
        className={cn(buttonStyles({ variant, size }), className)}
        {...props}
        disabled={props.disabled || (pending && props.type !== "button")}
      />
    );
  },
);
