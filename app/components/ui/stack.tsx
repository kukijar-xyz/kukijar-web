import type { ComponentProps } from "react";
import { cn } from "./cn";

export function Stack({ className, ...props }: ComponentProps<"div">) {
    return <div {...props} className={cn("flex flex-col gap-4", className)} />;
}
