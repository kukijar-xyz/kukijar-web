import { CircleAlert, X } from "lucide-react";
import * as m from "motion/react-m";
import { Toast } from "radix-ui";
import { useRef, type ReactNode } from "react";

export function ErrorToast({
  title,
  onDismiss,
  children,
}: {
  title?: string;
  onDismiss?: () => void;
  children?: ReactNode;
}) {
  const returnFocus = useRef<HTMLElement | null>(null);

  if (!title && !children) {
    return null;
  }

  return (
    <Toast.Root
      asChild
      onOpenChange={(open) => {
        if (!open) {
          onDismiss?.();
        }
      }}
    >
      <m.li
        className="error-toast"
        onFocusCapture={(event) => {
          const from = event.relatedTarget;
          if (
            from instanceof HTMLElement &&
            !event.currentTarget.contains(from)
          ) {
            returnFocus.current = from;
          }
        }}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <CircleAlert size={20} aria-hidden />
        <div>
          <Toast.Title>{title || children}</Toast.Title>
          {title && children && (
            <Toast.Description>{children}</Toast.Description>
          )}
        </div>
        <Toast.Close
          aria-label="Dismiss error"
          onClick={(event) => {
            // Leave the viewport before it unmounts so Radix resumes the next toast’s timer.
            if (returnFocus.current?.isConnected) {
              returnFocus.current.focus({ preventScroll: true });
            } else {
              event.currentTarget.blur();
            }
          }}
        >
          <X size={18} aria-hidden />
        </Toast.Close>
      </m.li>
    </Toast.Root>
  );
}
