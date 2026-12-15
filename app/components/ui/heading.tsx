import type { ComponentProps } from "react";
import { cn } from "./cn";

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
