import type { ComponentProps } from "react";
import { cn } from "./cn";

export function Row({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      {...props}
      className={cn("flex flex-wrap items-center gap-3", className)}
    />
  );
}
