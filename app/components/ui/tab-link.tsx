import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { Link, type LinkProps } from "react-router";

const MotionLink = m.create(Link);

export function TabLink(props: Pick<LinkProps, "to" | "className" | "aria-current" | "children">) {
    const reduced = useReducedMotion();

    return (
        <MotionLink
            {...props}
            prefetch="intent"
            viewTransition={!reduced}
            whileTap={{ opacity: 0.7 }}
            transition={{ duration: 0.12 }}
        />
    );
}
