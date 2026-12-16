import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { useRevalidator } from "react-router";
import { RequestError } from "../api/client";
import { PendingContext } from "./form";
import { Button, Status } from "./ui";

export function ApiForm<T>({
  submit,
  onSuccess,
  children,
  pending = "Saving…",
  success = "Saved",
  refresh = true,
  ...props
}: Omit<ComponentProps<"form">, "onSubmit" | "onSuccess"> & {
  submit: (form: FormData) => Promise<T>;
  onSuccess?: (result: T) => void | Promise<void>;
  pending?: string;
  success?: string;
  refresh?: boolean;
}) {
  const revalidator = useRevalidator();
  const form = useRef<HTMLFormElement>(null);
  const mutation = useMutation({
    mutationFn: submit,
    retry: false,
    onSuccess: async (result) => {
      await onSuccess?.(result);
      if (refresh) {
        await revalidator.revalidate();
      }
    },
  });
  useEffect(() => {
    const error = mutation.error;

    let field;
    if (error instanceof RequestError && error.field) {
      field = form.current?.elements.namedItem(error.field);
    } else {
      field = null;
    }

    if (field instanceof HTMLElement) {
      field.focus();
    }
  }, [mutation.error]);

  function renderStatus() {
    if (mutation.isPaused) {
      return "You’re offline. Waiting for a connection…";
    }

    if (mutation.isPending) {
      return pending;
    }

    if (mutation.isSuccess) {
      return success;
    }

    return null;
  }

  return (
    <PendingContext.Provider value={mutation.isPending}>
      <form
        {...props}
        ref={form}
        aria-busy={mutation.isPending}
        onSubmit={(event) => {
          event.preventDefault();
          if (mutation.isPending) {
            return;
          }

          mutation.mutate(new FormData(event.currentTarget));
        }}
      >
        <fieldset
          disabled={mutation.isPending}
          className="min-w-0 border-0 p-0"
        >
          {children}
        </fieldset>
        <Status error={mutation.isError}>
          {mutation.error?.message || renderStatus()}
        </Status>
        <noscript>
          Enable JavaScript to make changes. Reading still works without it.
        </noscript>
      </form>
    </PendingContext.Provider>
  );
}

export function ApiButton<T>({
  action,
  onSuccess,
  pending = "Saving…",
  errorTitle,
  success,
  refresh = true,
  children,
  ...props
}: Omit<ComponentProps<typeof Button>, "onClick" | "onSuccess"> & {
  action: () => Promise<T>;
  onSuccess?: (result: T) => void | Promise<void>;
  pending?: string;
  errorTitle?: string;
  success?: ReactNode;
  refresh?: boolean;
}) {
  const revalidator = useRevalidator();
  const mutation = useMutation({
    mutationFn: action,
    retry: false,
    onSuccess: async (result) => {
      await onSuccess?.(result);
      if (refresh) {
        await revalidator.revalidate();
      }
    },
  });

  function renderStatus() {
    if (mutation.isPaused) {
      return "You’re offline. Waiting for a connection…";
    }

    if (mutation.isSuccess) {
      return success;
    }

    return null;
  }

  return (
    <div className="inline-flex flex-col items-start">
      <Button
        {...props}
        type="button"
        disabled={props.disabled || mutation.isPending}
        aria-busy={mutation.isPending}
        onClick={() => mutation.mutate()}
      >
        {mutation.isPending ? pending : children}
      </Button>
      <Status error={mutation.isError} errorTitle={errorTitle}>
        {mutation.error?.message || renderStatus()}
      </Status>
    </div>
  );
}
