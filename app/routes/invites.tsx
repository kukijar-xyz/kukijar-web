import { useState } from "react";
import { ChevronLeft, Ellipsis } from "lucide-react";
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

export default function Invites() {
  const data = useLoaderData<typeof loader>();
  const me = useViewer();
  const [created, setCreated] = useState<string>();
  const profile = "/@" + me?.handle;

  function renderInviteForm() {
    if (!data.probation && !!data.left) {
      return (
        <ApiForm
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
          onSuccess={(result) => setCreated(result.data?.code)}
        >
          <h2>New invite link</h2>
          <label>
            Who is it for? <span>(optional)</span>
            <input name="for_name" maxLength={80} />
            <small>
              Only for you<span>, so you remember who each link went to</span>.
            </small>
          </label>
          <label>
            A note for them <span>(optional)</span>
            <textarea className="resize-none" name="note" maxLength={280} />
            <small>Shown on their invitation page. Up to 280 characters.</small>
          </label>
          <div>
            <Button type="submit" variant="primary">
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
    <div className="invite-page">
      <header>
        <Link to={profile} aria-label="Your profile">
          <ChevronLeft size={18} />
          <span>Your profile</span>
        </Link>
        <h1>Invite someone</h1>
      </header>
      <p>
        You have {data.left} {data.left === 1 ? "invite" : "invites"} to give.
      </p>
      {renderInviteForm()}
      <h2>Your invites</h2>
      <section>
        {data.invites?.map((item) => (
          <InviteRow
            key={item.code}
            invite={item}
            created={item.code === created}
          />
        ))}
        {!data.invites?.length && <p>No invites yet.</p>}
      </section>
      <aside>
        <h2>Inviting means vouching</h2>
        <ul>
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
      <footer>
        You earn more invites when readers value your cookies: positive
        reactions and saves. You’ll get a notification.
        <TextLink to={profile}>See your standing →</TextLink>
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
    <article>
      <div>
        {renderAvatar()}
        <div>
          <strong>{renderRecipient()}</strong>
          <small>
            {i.used_at ? "Joined " + date(i.used_at) : date(i.created_at)}
            {pending && " · expires " + date(i.expires_at)}
            {i.state === "expired" && " · not used, returned"}
          </small>
        </div>
        <span className="invite-state" data-state={i.state}>
          {renderState()}
        </span>
        {pending && (
          <>
            <button type="button" onClick={() => copy.mutate()}>
              {copyLabel}
            </button>
            <button
              type="button"
              disabled={cancel.isPending}
              onClick={() => cancel.mutate()}
            >
              Cancel
            </button>
            <Menu
              trigger={
                <button
                  type="button"
                  className="size-11 items-center justify-center rounded-full text-secondary"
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
          <TextLink to={"/@" + i.joined.handle}>View profile</TextLink>
        )}
      </div>
      {pending && (created || copy.isError) && (
        <div className="invite-ready">
          <input
            aria-label="Invite link"
            readOnly
            value={i.url}
            onFocus={(e) => e.currentTarget.select()}
          />
          <TextLink to={"/invite/" + i.code}>Preview</TextLink>
        </div>
      )}
      {copy.isError && <Status error>Couldn’t copy the invite link</Status>}
      <Status error={cancel.isError}>
        {cancel.error?.message || (cancel.isPending ? "Cancelling…" : null)}
      </Status>
    </article>
  );
}
