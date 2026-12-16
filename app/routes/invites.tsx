import { capture } from "../analytics";
import { metadata } from "../meta";
import { useState } from "react";
import { Mail, ChevronLeft, Ellipsis } from "lucide-react";
import { Link, useLoaderData, type LoaderFunctionArgs } from "react-router";
import { client } from "../api/client";
import { page } from "../api/forms.server";
import { api, requireViewer, result } from "../api/http.server";
import { ApiForm } from "../components/api-form";
import { useMutation } from "@tanstack/react-query";
import { useRevalidator } from "react-router";
import { date } from "../components/posts";
import { useViewer } from "./app";
import {
  EmptyState,
  Avatar,
  Button,
  Menu,
  MenuItem,
  TextLink,
  Status,
} from "../components/ui";
import type { Schema } from "../api/types";

export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => {
    await requireViewer(request);

    return result(api(request).GET("/api/v1/invites"));
  });

export const meta = () => metadata("Invites · kukijar");

export default function Invites() {
  const data = useLoaderData<typeof loader>();
  const me = useViewer();
  const [created, setCreated] = useState<string>();
  const profile = "/@" + me?.handle;

  function renderInviteForm() {
    if (!data.probation && !!data.left) {
      return (
        <ApiForm
          className="rounded-card border border-line bg-card p-4 desktop:p-5.5"
          key={created}
          success=""
          pending="Creating link…"
          submit={(form) =>
            client.POST("/api/v1/invites", {
              body: {
                for_name: String(form.get("for_name") || ""),
                note: String(form.get("note") || ""),
              },
            })
          }
          onSuccess={({ data }) => {
            capture("invite_created", { has_note: !!data?.note?.trim() });
            setCreated(data?.code);
          }}
        >
          <h2 className="text-subtitle font-bold max-desktop:hidden">
            New invite link
          </h2>
          <label className="mb-3.5 block text-sm leading-ui font-semibold desktop:my-4.5">
            Who is it for? <span>(optional)</span>
            <input name="for_name" maxLength={80} />
            <small>
              Only for you
              <span className="max-desktop:hidden">
                , so you remember who each link went to
              </span>
              .
            </small>
          </label>
          <label className="mb-3.5 block text-sm leading-ui font-semibold desktop:my-4.5">
            A note for them <span>(optional)</span>
            <textarea
              className="resize-none h-29.5 desktop:h-23.5"
              name="note"
              maxLength={280}
            />
            <small>Shown on their invitation page. Up to 280 characters.</small>
          </label>
          <div className="flex items-center gap-3 max-desktop:flex-col">
            <Button
              className="h-12 max-desktop:w-full desktop:h-11"
              type="submit"
              variant="primary"
            >
              Create invite link
            </Button>
            <small>Uses 1 invite. Works once, for 14 days.</small>
          </div>
        </ApiForm>
      );
    }

    return (
      <p>
        {data.probation
          ? "Invites unlock when your probation ends."
          : "No invites left. You earn more when readers value your kukis."}
      </p>
    );
  }

  return (
    <div className="invite-page leading-ui">
      <header className="max-desktop:-mx-3 max-desktop:flex max-desktop:min-h-16.25 max-desktop:items-center max-desktop:gap-4.5 max-desktop:border-b max-desktop:border-line max-desktop:bg-subtle max-desktop:px-5">
        <Link
          className="flex items-center gap-0.5 text-sm leading-ui text-secondary"
          to={profile}
          aria-label="Your profile"
        >
          <ChevronLeft size={18} />
          <span className="max-desktop:hidden">Your profile</span>
        </Link>
        <h1 className="text-lg leading-ui font-bold tracking-tight desktop:mt-4.5 desktop:mb-1.5 desktop:text-title">
          Invite someone
        </h1>
      </header>
      <p>
        You have {data.left} {data.left === 1 ? "invite" : "invites"} to give.
      </p>
      {renderInviteForm()}
      <h2 className="mx-1 mt-5.5 mb-3.5 text-xs leading-ui font-semibold tracking-eyebrow text-muted uppercase desktop:mx-0 desktop:mt-5 desktop:mb-2.5 desktop:text-caption">
        Your invites
      </h2>
      {!!data.invites?.length && (
        <section className="rounded-card border border-line bg-card">
          {data.invites?.map((item) => (
            <InviteRow
              key={item.code}
              invite={item}
              created={item.code === created}
            />
          ))}
        </section>
      )}
      {!data.invites?.length && (
        <EmptyState icon={Mail} title="No invites yet." />
      )}
      <aside className="mt-3.5 mb-4 rounded-card border border-line bg-card p-4 desktop:mt-8 desktop:p-4.5">
        <h2 className="mb-2.5 text-xs leading-ui font-semibold tracking-eyebrow text-muted uppercase desktop:text-caption">
          Inviting means vouching
        </h2>
        <ul className="list-disc text-sm leading-intro text-body desktop:pl-4.5">
          <li>Their profile shows “Invited by {me?.name}”.</li>
          <li>
            They skip probation and start as full members, so their kukis reach
            Explore right away.
          </li>
          <li>Moderators can see who invited whom.</li>
          <li>
            Invite people who learn and build in public honestly, in any field.
          </li>
        </ul>
      </aside>
      <footer className="text-caption leading-normal text-secondary max-desktop:hidden">
        You earn more invites when readers value your cookies: positive
        reactions and saves. You’ll get a notification.
        <TextLink
          className="mt-2.5 block font-semibold text-content"
          to={profile}
        >
          See your standing →
        </TextLink>
      </footer>
    </div>
  );
}

function InviteRow({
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

  function renderAvatar() {
    if (i.joined) {
      return <Avatar person={i.joined} tint />;
    }

    return <span className="invite-avatar">{pending ? "?" : "–"}</span>;
  }

  function renderRecipient() {
    if (i.joined) {
      return <Link to={"/@" + i.joined.handle}>{i.joined.name}</Link>;
    }

    if (i.for_name) {
      return "For " + i.for_name;
    }

    return "No name";
  }

  function renderState() {
    if (pending) {
      return "Pending";
    }

    if (i.state === "used") {
      return "Accepted";
    }

    return i.state;
  }

  return (
    <article className="border-t border-transparent px-3.5 py-3 text-sm leading-ui not-first:border-line-soft desktop:px-5 desktop:py-3.5">
      <div className="flex items-center gap-3 desktop:gap-3.5">
        {renderAvatar()}
        <div className="flex-1 wrap-anywhere">
          <strong className="text-label font-semibold">
            {renderRecipient()}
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
          {renderState()}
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
