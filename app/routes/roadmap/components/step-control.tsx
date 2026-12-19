import { Check } from "lucide-react";
import { client } from "../../../api/client";
import { ApiButton } from "../../../components/api-form";
import type { Step } from "./roadmap-step";

export function StepControl({
    step,
    trackId,
    editable,
}: {
    step: Step;
    trackId: string;
    editable?: boolean;
}) {
    const path = { id: trackId, step: step.id! };
    const checked = !!step.checked_at;

    if (editable) {
        if (checked) {
            return (
                <ApiButton
                    aria-label={"Mark incomplete: " + step.title}
                    pending="…"
                    action={() =>
                        client.DELETE("/api/v1/tracks/{id}/roadmap/steps/{step}/check", {
                            params: { path },
                        })
                    }
                >
                    <Check size={14} />
                </ApiButton>
            );
        }

        return (
            <ApiButton
                aria-label={"Check step: " + step.title}
                pending="…"
                action={() =>
                    client.PUT("/api/v1/tracks/{id}/roadmap/steps/{step}/check", {
                        params: { path },
                    })
                }
            />
        );
    }

    return (
        <span aria-label={checked ? "Completed" : "Incomplete"} role="img">
            {checked && <Check size={14} />}
        </span>
    );
}
