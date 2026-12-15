import type { VariantProps } from "class-variance-authority";
import { buttonStyles } from "./button-styles";
import { Link, type LinkProps } from "react-router";
import { cn } from "./cn";

export function LinkButton({
  variant,
  size,
  className,
  ...props
}: LinkProps & VariantProps<typeof buttonStyles>) {
  return (
    <Link
      {...props}
      className={cn(buttonStyles({ variant, size }), className)}
    />
  );
}
