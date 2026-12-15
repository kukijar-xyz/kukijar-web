import { forwardRef, type ComponentProps } from "react";
import { inputStyles } from "./input-styles";
import { cn } from "./cn";

export const Input = forwardRef<HTMLInputElement, ComponentProps<"input">>(
  function Input({ className, ...props }, ref) {
    return (
      <input {...props} ref={ref} className={cn(inputStyles, className)} />
    );
  },
);
