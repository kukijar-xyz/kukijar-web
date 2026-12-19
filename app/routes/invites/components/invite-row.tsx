import { useMutation } from "@tanstack/react-query";
import { Ellipsis } from "lucide-react";
import { Link, useRevalidator } from "react-router";
import { client } from "../../../api/client";
import type { Schema } from "../../../api/types";
import { date } from "../../../components/posts";
import {
  Avatar,
  Menu,
  MenuItem,
  Status,
  TextLink,
} from "../../../components/ui";

export function InviteRow({
  invite: i,
  created,
}: {
  invite: Schema<"Invite">;
  created: boolean;
}) {
  const revalidator = useRevalidator();
  const cancel = useMutation({
    mutationFn: () =>
      client.DELETE("/api/v1/invites/{code}", {
        params: { path: { code: i.code! } },
      }),
    onSuccess: () => revalidator.revalidate(),
  });
  const copy = useMutation({
    mutationFn: async () => navigator.clipboard.writeText(i.url!),
  });
  const pending = i.state === "valid";
  const copyLabel = copy.isSuccess ? "Copied" : "Copy link";

  let state: string | undefined = i.state;
  if (pending) {
    state = "Pending";
  } else if (i.state === "used") {
    state = "Accepted";
  }

  return (
    <article className="border-t border-transparent px-3.5 py-3 text-sm leading-ui not-first:border-line-soft desktop:px-5 desktop:py-3.5">
      <div className="flex items-center gap-3 desktop:gap-3.5">
        {i.joined ? (
          <Avatar person={i.joined} tint />
        ) : (
          <span className="invite-avatar">{pending ? "?" : "–"}</span>
        )}
        <div className="flex-1 wrap-anywhere">
          <strong className="text-label font-semibold">
            {i.joined ? (
              <Link to={"/@" + i.joined.handle}>{i.joined.name}</Link>
            ) : (
              i.for_name || "No name"
            )}
          </strong>
          <small className="mt-0.5 max-desktop:text-xs max-desktop:leading-ui">
            {i.used_at ? "Joined " + date(i.used_at) : date(i.created_at)}
            {pending && " · expires " + date(i.expires_at)}
            {i.state === "expired" && " · not used, returned"}
          </small>
        </div>
        <span
          className="invite-state bg-soft px-2 py-0.75 text-xs leading-ui font-semibold text-body capitalize desktop:px-2.25"
          data-state={i.state}
        >
          {state}
        </span>
        {pending && (
          <>
            <button
              className="hidden p-1.5 text-caption font-semibold desktop:block"
              type="button"
              onClick={() => copy.mutate()}
            >
              {copyLabel}
            </button>
            <button
              type="button"
              className="hidden p-1.5 text-caption font-medium text-secondary desktop:block"
              disabled={cancel.isPending}
              onClick={() => cancel.mutate()}
            >
              Cancel
            </button>
            <Menu
              trigger={
                <button
                  type="button"
                  className="flex size-11 items-center justify-center rounded-full p-1.5 text-secondary desktop:hidden"
                  aria-label="Invite options"
                >
                  <Ellipsis size={18} />
                </button>
              }
            >
              <MenuItem onSelect={() => copy.mutate()}>{copyLabel}</MenuItem>
              <MenuItem onSelect={() => cancel.mutate()}>
                Cancel invite
              </MenuItem>
            </Menu>
          </>
        )}
        {i.joined && (
          <TextLink
            className="text-caption font-semibold max-desktop:hidden"
            to={"/@" + i.joined.handle}
          >
            View profile
          </TextLink>
        )}
      </div>
      {pending && (created || copy.isError) && (
        <div className="flex items-center gap-3 desktop:gap-3.5">
          <input
            aria-label="Invite link"
            readOnly
            value={i.url}
            onFocus={(e) => e.currentTarget.select()}
          />
          <TextLink
            className="text-caption font-semibold"
            to={"/invite/" + i.code}
          >
            Preview
          </TextLink>
        </div>
      )}
      {copy.isError && <Status error>Couldn’t copy the invite link</Status>}
      <Status error={cancel.isError}>
        {cancel.error?.message || (cancel.isPending ? "Cancelling…" : null)}
      </Status>
    </article>
  );
}
