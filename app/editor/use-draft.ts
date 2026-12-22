import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { client, RequestError } from "@api/client";
import { hasWriting, type Content } from "./content";

export type DraftSnapshot = { content: Content; track_id: string | null };

// shortcut: unsaved new drafts share one recovery copy per user, so two new-draft tabs overwrite each other's copy.
export const NEW_DRAFT = "new";

export function useDraft(
    // Null until the server makes the draft on its first save.
    initialId: string | null,
    initialRevision: number,
    userId: string,
    initial: DraftSnapshot,
    initialImages: Record<string, string> = {},
) {
    const [images, setImages] = useState(initialImages);
    const recovery = useRef<{ key: string; raw: string } | null>(null);
    const [snapshot, setSnapshot] = useState(initial);
    const [ready, setReady] = useState(false);
    const [notice, setNotice] = useState("");
    const [storageError, setStorageError] = useState("");
    const [saved, setSaved] = useState(JSON.stringify(initial));

    const session = useRef<{ id: string | null; revision: number; deleted: boolean }>({
        id: initialId,
        revision: initialRevision,
        deleted: false,
    });

    const recoveryId = useRef(initialId ?? NEW_DRAFT);
    const latest = useRef(snapshot);

    latest.current = snapshot;
    const complete = useRef(false);
    const key = (id: string) => `kk-draft:${userId}:${id}`;

    function clearRecovery() {
        const copy = recovery.current;

        if (copy && localStorage.getItem(copy.key) === copy.raw) {
            localStorage.removeItem(copy.key);
        }

        recovery.current = null;
    }

    useEffect(() => {
        try {
            const raw = localStorage.getItem(key(recoveryId.current));

            if (raw) {
                const backup = JSON.parse(raw) as DraftSnapshot & {
                    base_revision?: number;
                    image_urls?: Record<string, string>;
                };

                if (
                    backup.content?.v === 1 &&
                    Array.isArray(backup.content.chunks) &&
                    backup.content.chunks.every(
                        (chunk) => typeof chunk.id === "string" && Array.isArray(chunk.blocks),
                    )
                ) {
                    recovery.current = { key: key(recoveryId.current), raw };

                    const restored = {
                        content: backup.content,
                        track_id: backup.track_id,
                    };

                    if (JSON.stringify(restored) === JSON.stringify(initial)) {
                        clearRecovery();
                        setReady(true);

                        return;
                    }

                    session.current.revision = backup.base_revision ?? 0;
                    setImages({ ...backup.image_urls, ...initialImages });
                    setSnapshot(restored);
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

    async function update(id: string, copy: DraftSnapshot) {
        const { data } = await client.PUT("/api/v1/drafts/{id}", {
            params: { path: { id } },
            body: { ...copy, base_revision: session.current.revision },
        });

        return data;
    }

    // The server makes the id. A lost response can't be told from a failure, so this never retries.
    async function create(copy: DraftSnapshot) {
        const { data } = await client.POST("/api/v1/drafts", { body: copy });

        if (!data?.id) {
            throw new Error("The server didn't confirm the save. Your text is still here.");
        }

        session.current.id = data.id;
        session.current.revision = 0;

        return data;
    }

    const save = useMutation({
        scope: { id: `draft:${initialId}` },
        retry: false,
        networkMode: "always",
        mutationFn: async (copy: DraftSnapshot) => {
            if (complete.current && session.current.id) {
                return { id: session.current.id, revision: session.current.revision };
            }

            if (session.current.deleted) {
                throw new Error(
                    "Another device deleted this draft. Your text is still here. Save a new copy to continue.",
                );
            }

            let data;

            try {
                data = session.current.id
                    ? await update(session.current.id, copy)
                    : await create(copy);
            } catch (error) {
                if (error instanceof RequestError && [404, 410].includes(error.status)) {
                    session.current.deleted = true;
                    throw new Error(
                        "Another device deleted this draft. Your text is still here. Save a new copy to continue.",
                        { cause: error },
                    );
                }

                if (!(error instanceof RequestError && error.status === 409)) {
                    throw error;
                }

                setNotice(
                    "This draft changed on another device. Your changes are being saved as a new copy.",
                );

                data = await create(copy);
            }

            if (typeof data?.revision !== "number") {
                throw new Error("The server didn't confirm the save. Your text is still here.");
            }

            session.current.revision = data.revision;

            if (session.current.id && session.current.id !== initialId) {
                recoveryId.current = session.current.id;
                const url = new URL(window.location.href);

                url.searchParams.set("draft", session.current.id);
                window.history.replaceState(window.history.state, "", url);
            }

            setSaved(JSON.stringify(copy));

            return { id: session.current.id!, revision: data.revision };
        },
    });

    // A draft the server has never seen is created only once there's writing, not for a track or step choice.
    const dirty =
        JSON.stringify(snapshot) !== saved &&
        (session.current.revision > 0 || hasWriting(snapshot.content));

    const saveNow = save.mutateAsync;

    useEffect(() => {
        if (!ready || complete.current) {
            return;
        }

        try {
            if (!dirty && !save.isPending) {
                clearRecovery();

                return;
            }

            const storageKey = key(recoveryId.current);

            const raw = JSON.stringify({
                ...snapshot,
                base_revision: session.current.revision,
                image_urls: images,
            });

            localStorage.setItem(storageKey, raw);

            if (recovery.current?.key !== storageKey) {
                clearRecovery();
            }

            recovery.current = { key: storageKey, raw };
        } catch {
            setStorageError(
                "Device recovery is unavailable. Keep this page open until your draft is saved.",
            );
        }
    }, [snapshot, ready, dirty, saved, images, save.isPending, initialId, userId]);

    useEffect(() => {
        if (!ready || !dirty || complete.current) {
            return;
        }

        // A new draft waits for a real pause in typing before the server sees it.
        const delay = session.current.revision > 0 ? 700 : 3000;

        const timer = setTimeout(() => {
            void saveNow(snapshot).catch(() => {});
        }, delay);

        return () => clearTimeout(timer);
    }, [snapshot, ready, dirty, saveNow]);

    useEffect(() => {
        const warn = (event: BeforeUnloadEvent) => {
            if (dirty && !complete.current) {
                event.preventDefault();
            }
        };

        // Closing the tab only updates a draft; a new one stays in the device copy, never a blind POST.
        const flush = () => {
            const id = session.current.id;

            if (!id || !dirty || save.isPending || session.current.deleted || complete.current) {
                return;
            }

            void client
                .PUT("/api/v1/drafts/{id}", {
                    params: { path: { id } },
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
            clearRecovery();
        } catch {
            /* The completed draft needs no recovery copy. */
        }
    }

    return {
        snapshot,
        setSnapshot,
        images,
        setImages,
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
