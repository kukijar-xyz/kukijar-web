import { capture } from "@app/analytics";
import { client } from "@api/client";
import type { Schema } from "@api/types";
import { ApiButton } from "@components/api-form";
import { Button, Confirm } from "@components/ui";

export function EndRead({
    read,
    count,
}: {
    read: Schema<"ReadPage">;
    // The number of pending requests.
    count: number;
}) {
    return (
        <section className="host-end flex flex-col items-start justify-between gap-3 rounded-tile border border-line bg-card p-3.5 desktop:flex-row desktop:items-center desktop:gap-5 desktop:rounded-card desktop:px-6 desktop:py-4">
            <div>
                <h2 className="text-base leading-normal font-bold text-content max-desktop:mb-2 max-desktop:leading-ui">
                    End the read early
                </h2>
                Every chapter opens today and requests close. Tracks
                <span className="hidden desktop:inline">, kukis and chapter pages</span>
                <span className="desktop:hidden"> and kukis</span> stay. You can’t undo it.
            </div>
            <Confirm
                title="End the read now?"
                cancel="Keep reading"
                description={
                    <>
                        {`Every chapter opens today, so members can post to any chapter. Requests close${count ? ", including the " + count + " waiting now" : ""}. `}
                        <span>
                            Every track, kuki and chapter page stays. Nobody can restart or delete
                            the read.
                        </span>
                    </>
                }
                trigger={<Button>End the read…</Button>}
            >
                <ApiButton
                    variant="danger"
                    action={() =>
                        client.POST("/api/v1/reads/{slug}/end", {
                            params: { path: { slug: read.slug! } },
                        })
                    }
                    pending="Ending…"
                    onSuccess={() =>
                        capture("read_ended", {
                            club_id: read.id,
                            club_slug: read.slug,
                            early: true,
                        })
                    }
                >
                    End the read
                </ApiButton>
            </Confirm>
        </section>
    );
}
