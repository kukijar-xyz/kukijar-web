import type { ComponentProps } from "react";
import { inputStyles } from "./input-styles";
import { cn } from "./cn";

export function Select({ className, ...props }: ComponentProps<"select">) {
    return <select {...props} className={cn(inputStyles, className)} />;
}
