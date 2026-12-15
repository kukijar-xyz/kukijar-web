import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { Link, type LinkProps } from "react-router";
import { cn } from "./cn";
import { press } from "./motion";

const MotionLink = m.create(Link);

export function TabLink(
  props: Pick<LinkProps, "to" | "className" | "aria-current" | "children">,
) {
  const reduced = useReducedMotion();

  return (
    <MotionLink
      {...props}
      className={cn("tab-link", props.className)}
      viewTransition={!reduced}
      whileTap={press}
      transition={{ type: "spring", stiffness: 540, damping: 22 }}
    >
      {props.children}
      {props["aria-current"] && (
        <span className="tab-indicator" aria-hidden="true" />
      )}
    </MotionLink>
  );
}
