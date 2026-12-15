import type { ComponentProps } from "react";
import { inputStyles } from "./input-styles";
import { cn } from "./cn";

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea {...props} className={cn(inputStyles, "min-h-28", className)} />
  );
}
