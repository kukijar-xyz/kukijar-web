import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { Link, type LinkProps } from "react-router";
import { press } from "./motion";

const MotionLink = m.create(Link);

export function TabLink(
  props: Pick<LinkProps, "to" | "className" | "aria-current" | "children">,
) {
  const reduced = useReducedMotion();

  return (
    <MotionLink
      {...props}
      viewTransition={!reduced}
      whileTap={press}
      transition={{ type: "spring", stiffness: 540, damping: 22 }}
    />
  );
}
