import { useMutation } from "@tanstack/react-query";
import { Ellipsis } from "lucide-react";
import { Link, useRevalidator } from "react-router";
import { client } from "../../../api/client";
import type { Schema } from "../../../api/types";
import { date } from "../../../dates";
import { Avatar, Menu, MenuItem, ErrorToast, TextLink } from "../../../components/ui";

export function InviteRow({ invite, created }: { invite: Schema<"Invite">; created: boolean }) {
    const revalidator = useRevalidator();

    const cancel = useMutation({
        mutationFn: () =>
            client.DELETE("/api/v1/invites/{code}", {
                params: { path: { code: invite.code! } },
            }),
        onSuccess: () => revalidator.revalidate(),
    });

    const copy = useMutation({
        mutationFn: async () => navigator.clipboard.writeText(invite.url!),
    });

    const pending = invite.state === "valid";
    const copyLabel = copy.isSuccess ? "Copied" : "Copy link";

    let state: string | undefined = invite.state;

    if (pending) {
        state = "Pending";
    } else if (invite.state === "used") {
        state = "Accepted";
    }

    return (
        <article className="border-t border-transparent px-3.5 py-3 text-sm leading-ui not-first:border-line-soft desktop:px-5 desktop:py-3.5">
            <div className="flex items-center gap-3 desktop:gap-3.5">
                {invite.joined ? (
                    <Avatar person={invite.joined} tint />
                ) : (
                    <span className="invite-avatar">{pending ? "?" : "–"}</span>
                )}
                <div className="flex-1 wrap-anywhere">
                    <strong className="text-label font-semibold">
                        {invite.joined ? (
                            <Link to={"/@" + invite.joined.handle}>{invite.joined.name}</Link>
                        ) : (
                            invite.for_name || "No name"
                        )}
                    </strong>
                    <small className="mt-0.5 max-desktop:text-xs max-desktop:leading-ui">
                        {invite.used_at
                            ? "Joined " + date(invite.used_at)
                            : date(invite.created_at)}
                        {pending && " · expires " + date(invite.expires_at)}
                        {invite.state === "expired" && " · not used, returned"}
                    </small>
                </div>
                <span
                    className="invite-state bg-soft px-2 py-0.75 text-xs leading-ui font-semibold text-body capitalize desktop:px-2.25"
                    data-state={invite.state}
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
                            <MenuItem onSelect={() => cancel.mutate()}>Cancel invite</MenuItem>
                        </Menu>
                    </>
                )}
                {invite.joined && (
                    <TextLink
                        className="text-caption font-semibold max-desktop:hidden"
                        to={"/@" + invite.joined.handle}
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
                        value={invite.url}
                        onFocus={(event) => event.currentTarget.select()}
                    />
                    <TextLink className="text-caption font-semibold" to={"/invite/" + invite.code}>
                        Preview
                    </TextLink>
                </div>
            )}
            {copy.isError && (
                <ErrorToast key={copy.submittedAt}>Couldn’t copy the invite link</ErrorToast>
            )}
            {cancel.error && (
                <ErrorToast key={cancel.submittedAt}>{cancel.error.message}</ErrorToast>
            )}
        </article>
    );
}
