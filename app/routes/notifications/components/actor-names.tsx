import { Fragment } from "react";
import type { Notice } from "../utils/excerpts";

export function ActorNames({ notice: n }: { notice: Notice }) {
  return (
    <>
      {n.actors?.map((actor, index) => (
        <Fragment key={actor.handle}>
          {index > 0 && ", "}
          <strong>{actor.name}</strong>
        </Fragment>
      ))}
      {n.has_more && " and others"}
    </>
  );
}
