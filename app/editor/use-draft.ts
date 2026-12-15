import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ulid } from "ulid";
import { client, RequestError } from "../api/client";
import type { Content } from "./content";

export type DraftSnapshot = { content: Content; track_id: string | null };

export function useDraft(
  initialId: string,
  initialRevision: number,
  userId: string,
  initial: DraftSnapshot,
) {
  const [snapshot, setSnapshot] = useState(initial);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState("");
  const [storageError, setStorageError] = useState("");
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const session = useRef({
    id: initialId,
    revision: initialRevision,
    deleted: false,
  });
  const latest = useRef(snapshot);
  latest.current = snapshot;
  const complete = useRef(false);
  const key = (id: string) => `kk-draft:${userId}:${id}`;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key(initialId));
      if (raw) {
        const backup = JSON.parse(raw) as DraftSnapshot;
        if (
          backup.content?.v === 1 &&
          Array.isArray(backup.content.chunks) &&
          backup.content.chunks.every(
            (chunk) =>
              typeof chunk.id === "string" && Array.isArray(chunk.blocks),
          )
        ) {
          setSnapshot(backup);
          setNotice("Recovered your unsaved draft from this device.");
        }
      }
    } catch {
      setStorageError(
        "Device recovery is unavailable. Keep this page open until your draft is saved.",
      );
    }
    setReady(true);
  }, [initialId, userId]);

  const save = useMutation({
    scope: { id: `draft:${initialId}` },
    retry: false,
    networkMode: "always",
    mutationFn: async (copy: DraftSnapshot) => {
      if (complete.current) {
        return { id: session.current.id, revision: session.current.revision };
      }

      if (session.current.deleted) {
        throw new Error(
          "Another device deleted this draft. Your text is still here. Save a new copy to continue.",
        );
      }

      let data;
      try {
        ({ data } = await client.PUT("/api/v1/drafts/{id}", {
          params: { path: { id: session.current.id } },
          body: { ...copy, base_revision: session.current.revision },
        }));
      } catch (error) {
        if (
          error instanceof RequestError &&
          [404, 410].includes(error.status)
        ) {
          session.current.deleted = true;
          throw new Error(
            "Another device deleted this draft. Your text is still here. Save a new copy to continue.",
            { cause: error },
          );
        }

        if (!(error instanceof RequestError && error.status === 409)) {
          throw error;
        }

        session.current.id = ulid();
        session.current.revision = 0;
        setNotice(
          "This draft changed on another device. Your changes are being saved as a new copy.",
        );
        ({ data } = await client.PUT("/api/v1/drafts/{id}", {
          params: { path: { id: session.current.id } },
          body: { ...copy, base_revision: 0 },
        }));
      }
      if (typeof data?.revision !== "number") {
        throw new Error(
          "The server didn't confirm the save. Your text is still here.",
        );
      }

      session.current.revision = data.revision;
      if (session.current.id !== initialId) {
        const url = new URL(window.location.href);
        url.searchParams.set("draft", session.current.id);
        window.history.replaceState(window.history.state, "", url);
        try {
          localStorage.setItem(
            key(session.current.id),
            JSON.stringify(latest.current),
          );
        } catch {
          /* Keep the original recovery copy if storage is full. */
        }
      }

      setSaved(JSON.stringify(copy));
      if (JSON.stringify(latest.current) === JSON.stringify(copy)) {
        try {
          localStorage.removeItem(key(initialId));
          localStorage.removeItem(key(session.current.id));
        } catch {
          /* The server has confirmed this copy. */
        }
      }

      return { id: session.current.id, revision: data.revision };
    },
  });
  const dirty = JSON.stringify(snapshot) !== saved;
  const saveNow = save.mutateAsync;

  useEffect(() => {
    if (!ready || !dirty || complete.current) {
      return;
    }

    try {
      localStorage.setItem(key(session.current.id), JSON.stringify(snapshot));
    } catch {
      setStorageError(
        "Device recovery is unavailable. Keep this page open until your draft is saved.",
      );
    }
    const timer = setTimeout(() => {
      void saveNow(snapshot).catch(() => {});
    }, 700);

    return () => clearTimeout(timer);
  }, [snapshot, ready, dirty, initialId, userId, saveNow]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty && !complete.current) {
        event.preventDefault();
      }
    };
    const flush = () => {
      if (
        !dirty ||
        save.isPending ||
        session.current.deleted ||
        complete.current
      ) {
        return;
      }

      void client
        .PUT("/api/v1/drafts/{id}", {
          params: { path: { id: session.current.id } },
          body: { ...latest.current, base_revision: session.current.revision },
          keepalive: true,
        })
        .catch(() => {});
    };
    window.addEventListener("beforeunload", warn);
    window.addEventListener("pagehide", flush);

    return () => {
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("pagehide", flush);
    };
  }, [dirty, save.isPending]);

  function finish() {
    complete.current = true;
    try {
      localStorage.removeItem(key(initialId));
      localStorage.removeItem(key(session.current.id));
    } catch {
      /* The completed draft needs no recovery copy. */
    }
  }

  return {
    snapshot,
    setSnapshot,
    ready,
    dirty,
    save,
    notice,
    storageError,
    session,
    complete,
    finish,
  };
}
