import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import type { ReactNode } from "react";
import { cn } from "./cn";

export function Status({
  children,
  error,
}: {
  children?: ReactNode;
  error?: boolean;
}) {
  return (
    <AnimatePresence initial={false}>
      {children && (
        <m.p
          key={error ? "error" : "status"}
          role={error ? "alert" : "status"}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className={cn("text-sm", error ? "text-danger" : "text-success")}
        >
          {children}
        </m.p>
      )}
    </AnimatePresence>
  );
}
