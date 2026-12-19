import { Link } from "react-router";
import { capture } from "@app/analytics";
import { client } from "@api/client";
import type { Schema } from "@api/types";
import { ApiButton } from "@components/api-form";
import { date } from "@app/dates";
import { Avatar } from "@components/ui";

type Read = Schema<"ReadPage">;

export function RequestCard({
    read,
    request,
    full,
}: {
    read: Read;
    request: NonNullable<Read["requests"]>[number];
    // True when no places are left, so approving is off.
    full: boolean;
}) {
    const params = { path: { slug: read.slug!, user: request.user_id! } };

    return (
        <article className="grid gap-2.5 rounded-tile border border-line bg-card p-3.5 wrap-anywhere desktop:gap-1.5 desktop:rounded-card desktop:border-line-soft desktop:p-4">
            <header className="flex items-center gap-2.5 text-label leading-title font-semibold text-content desktop:mb-1.5 desktop:gap-4">
                <Avatar person={request} initialsColor="var(--color-white)" />
                <Link className="min-w-0 flex-1" to={"/@" + request.handle}>
                    {request.name}
                    <small>
                        @{request.handle} · asked {date(request.at)}
                    </small>
                </Link>
                {request.again && (
                    <b className="rounded-panel border border-line-strong px-2 py-1 text-xs leading-ui font-semibold whitespace-nowrap text-secondary">
                        Asked again
                    </b>
                )}
            </header>
            <h3 className="text-xs leading-ui font-semibold tracking-section text-muted uppercase desktop:text-secondary">
                <span className="max-desktop:hidden">{read.question}</span>
                <span className="desktop:hidden">Their answer</span>
            </h3>
            <p className="rounded-input border border-line-soft bg-subtle px-3 py-2.5 whitespace-pre-wrap">
                {request.answer}
            </p>
            <small className="desktop:mt-0.5">Track name: {request.track_name}</small>
            {request.again && (
                <small>
                    You declined {request.name} once. Declining again means they can’t ask to join
                    this read any more.
                </small>
            )}
            <footer className="grid grid-cols-2 items-center gap-2 desktop:flex desktop:flex-wrap desktop:gap-2.5">
                <ApiButton
                    variant="primary"
                    disabled={full}
                    className="host-approve"
                    action={() =>
                        client.POST("/api/v1/reads/{slug}/requests/{user}/approve", {
                            params,
                        })
                    }
                    pending="Approving…"
                    onSuccess={() =>
                        capture("read_joined", {
                            distinct_id: request.user_id,
                            club_id: read.id,
                            club_slug: read.slug,
                        })
                    }
                >
                    Approve
                </ApiButton>
                <ApiButton
                    action={() =>
                        client.POST("/api/v1/reads/{slug}/requests/{user}/decline", {
                            params,
                        })
                    }
                    pending="Declining…"
                >
                    Decline
                </ApiButton>
            </footer>
        </article>
    );
}
