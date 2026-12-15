import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { AlertDialog as A } from "radix-ui";
import { useState, type ReactNode } from "react";
import { Button } from "./button";

export function Confirm({
  cancel = "Cancel",
  title,
  description,
  trigger,
  children,
}: {
  cancel?: string;
  title: string;
  description: ReactNode;
  trigger: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <A.Root open={open} onOpenChange={setOpen}>
      <A.Trigger asChild>{trigger}</A.Trigger>
      <AnimatePresence>
        {open && (
          <A.Portal forceMount>
            <A.Overlay forceMount asChild>
              <m.div
                className="fixed inset-0 z-40 bg-(--bg-overlay)"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              />
            </A.Overlay>
            <A.Content forceMount asChild>
              <m.div
                className="confirm-panel"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
              >
                <A.Title>{title}</A.Title>
                <A.Description>{description}</A.Description>
                <div className="confirm-actions">
                  <A.Cancel asChild>
                    <Button>{cancel}</Button>
                  </A.Cancel>
                  {children}
                </div>
              </m.div>
            </A.Content>
          </A.Portal>
        )}
      </AnimatePresence>
    </A.Root>
  );
}
