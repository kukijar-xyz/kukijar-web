import type { ComponentProps } from "react";
import { cn } from "./cn";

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
