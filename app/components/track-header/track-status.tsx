import { useMutation } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { useRevalidator } from "react-router";
import { client } from "../../api/client";
import type { Schema } from "../../api/types";
import { ErrorToast } from "../ui";

export function TrackStatus({
    track,
    editable,
}: {
    track: Schema<"TrackDetail">;
    editable: boolean;
}) {
    const revalidator = useRevalidator();

    const save = useMutation({
        mutationFn: (status: NonNullable<typeof track.status>) =>
            client.PUT("/api/v1/tracks/{id}/status", {
                params: { path: { id: track.id! } },
                body: { status },
            }),
        onSuccess: () => revalidator.revalidate(),
    });

    const status = save.isPending ? save.variables : track.status;

    return (
        <div className="track-status" data-status={status}>
            {editable ? (
                <>
                    <select
                        aria-label="Track status"
                        value={status}
                        disabled={save.isPending}
                        onChange={(event) =>
                            save.mutate(event.target.value as NonNullable<typeof track.status>)
                        }
                    >
                        <option value="active">Active</option>
                        <option value="paused">Paused</option>
                        <option value="completed">Completed</option>
                    </select>
                    <ChevronDown size={13} />
                </>
            ) : (
                status
            )}
            {save.error && <ErrorToast key={save.submittedAt}>{save.error.message}</ErrorToast>}
        </div>
    );
}
