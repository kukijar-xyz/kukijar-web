import { Fragment } from "react";
import type { Notice } from "@routes/notifications/utils/excerpts";

export function ActorNames({ notice }: { notice: Notice }) {
    return (
        <>
            {notice.actors?.map((actor, index) => (
                <Fragment key={actor.handle}>
                    {index > 0 && ", "}
                    <strong>{actor.name}</strong>
                </Fragment>
            ))}
            {notice.has_more && " and others"}
        </>
    );
}
