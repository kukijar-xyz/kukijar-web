import { Link, type LinkProps } from "react-router";
import { cn } from "./cn";

export function TextLink({ className, ...props }: LinkProps) {
  return (
    <Link
      {...props}
      className={cn("underline hover:text-secondary", className)}
    />
  );
}
