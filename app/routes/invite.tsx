import { capture } from "../analytics";
import { metadata } from "../meta";
import {
  useLoaderData,
  useNavigate,
  Link,
  type LoaderFunctionArgs,
} from "react-router";
import { page } from "../api/forms.server";
import { api, appOrigin, result, viewer } from "../api/http.server";
import { client } from "../api/client";
import { ApiButton } from "../components/api-form";
import { AuthLayout } from "../components/auth-layout";
import { Providers } from "../components/providers";
import { Avatar, LinkButton, TextLink } from "../components/ui";

export const loader = ({ request, params }: LoaderFunctionArgs) =>
  page(async () => {
    const invite = await result(
      api(request).GET("/api/v1/invites/{code}", {
        params: { path: { code: params.code! } },
      }),
    );
    const handle = invite.inviter?.handle;

    let profile;
    if (handle && invite.state === "valid") {
      profile = await api(request).GET("/api/v1/users/{handle}", {
        params: { path: { handle } },
      });
    } else {
      profile = null;
    }

    return {
      invite,
      url: appOrigin(request) + "/invite/" + encodeURIComponent(params.code!),
      tracks: profile?.data?.tracks
        ?.filter((track) => track.status === "active")
        .slice(0, 2),
      me: await viewer(request),
    };
  });

function expiry(value: string) {
  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}

export const meta = ({
  loaderData: data,
}: {
  loaderData?: Awaited<ReturnType<typeof loader>>;
}) => {
  if (!data?.invite.inviter?.name) {
    return metadata("Invitation · kukijar");
  }

  const { invite, tracks, url } = data;
  const { name, photo_url } = data.invite.inviter;
  const first = name.split(" ")[0];
  const parts = [];
  if (invite.note) {
    parts.push(`“${invite.note}” — ${first}.`);
  }
  if (tracks?.length) {
    const titles = tracks.map((track) => track.title).join(" and ");
    parts.push(`${first} is learning ${titles}.`);
  }
  if (invite.state === "valid") {
    parts.push(
      "Accept to start your own tracks and share what you learn as kukis.",
    );
    if (invite.expires_at) {
      parts.push(`Single-use invite, expires on ${expiry(invite.expires_at)}.`);
    }
  } else {
    parts.push(
      "This invite can no longer be used, but kukijar is open to read.",
    );
  }

  let thumbnail;
  if (photo_url) {
    thumbnail = new URL(photo_url, url).href;
  }

  return metadata(
    `${name} invited you to post on kukijar`,
    parts.join(" "),
    url,
    { noindex: true, thumbnail },
  );
};

export default function Invite() {
  const { invite, me, tracks } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const first = invite.inviter?.name?.split(" ")[0];

  function renderInvitation() {
    if (invite.state === "valid") {
      function renderJoinAction() {
        if (me) {
          return (
            <ApiButton
              action={() =>
                client.POST("/api/v1/invites/{code}/accept", {
                  params: { path: { code: invite.code! } },
                })
              }
              refresh={false}
              pending="Accepting…"
              onSuccess={() => {
                const inviter_id = invite.inviter?.id;
                capture("invite_accepted", {
                  distinct_id: me?.id,
                  inviter_id,
                  inviter_handle: invite.inviter?.handle,
                  $set: { inviter_id, probation: false },
                });
                return navigate("/tracks/new");
              }}
              variant="primary"
            >
              Accept invite and start a track
            </ApiButton>
          );
        }

        return (
          <>
            <h2 className="text-label font-bold text-provider">
              Accept and create your account
            </h2>
            <Providers next={"/invite/" + invite.code} />
          </>
        );
      }

      return (
        <>
          <div className="invite-benefits">
            <h2 className="text-label font-bold text-provider">
              What this invite gives you
            </h2>
            <div>
              <span>✍️</span>
              <p>
                <strong>Start as a full member</strong>You skip probation. Your
                kukis show in feeds, on Explore and on topic pages from the
                first one.
              </p>
            </div>
            <div>
              <span>🤝</span>
              <p>
                <strong>{first} vouches for you</strong>Your profile shows
                “Invited by{" "}
                <Link to={"/@" + invite.inviter?.handle}>
                  {invite.inviter?.name}
                </Link>
                ”. How you post reflects on both of you.
              </p>
            </div>
            <div>
              <span>🎟️</span>
              <p>
                <strong>Invite others right away</strong>You get 2 invites of
                your own when you accept.
              </p>
            </div>
          </div>
          <details className="border-y border-line py-4 text-sm leading-excerpt">
            <summary className="cursor-pointer text-label leading-ui font-semibold text-provider">
              The house rules (3)
            </summary>
            <ol>
              <li>Every kuki goes in a track.</li>
              <li>Show the real work.</li>
              <li>React to the work, not the person.</li>
            </ol>
            <TextLink to="/rules">Read the full house rules</TextLink>
          </details>
          {renderJoinAction()}
          <small className="text-center text-caption text-muted">
            Single-use invite
            {invite.expires_at &&
              " · expires on " + expiry(invite.expires_at)}{" "}
            · accepting means you agree to the house rules
          </small>
        </>
      );
    }

    return (
      <>
        <p>
          This invitation is {invite.state}. You can still sign in without an
          invite and start on probation.
        </p>
        <LinkButton to="/login">Sign in without an invite</LinkButton>
      </>
    );
  }

  return (
    <AuthLayout className="invitation max-desktop:pb-7">
      <section className="flex w-full flex-col gap-6 rounded-sheet border border-line bg-card px-4.5 py-5.5 desktop:rounded-panel desktop:p-8">
        <Avatar person={invite.inviter} />
        <h1 className="-mt-2.5 text-center leading-title font-bold tracking-heading text-provider dark:text-content">
          {invite.inviter?.name} invited you to learn and build in public on
          kukijar
        </h1>
        {!!tracks?.length && (
          <p className="-mt-2.5 text-center text-sm leading-summary text-secondary">
            {first} is working on{" "}
            {tracks.map((track, i) => (
              <span key={track.id}>
                {i > 0 && " and "}
                <TextLink
                  className="font-semibold text-content"
                  to={`/@${invite.inviter?.handle}/${track.slug}`}
                >
                  {track.title}
                </TextLink>
              </span>
            ))}
          </p>
        )}
        {invite.note && (
          <blockquote className="rounded-tile bg-page px-4.5 py-4 font-serif text-lg leading-copy wrap-anywhere italic">
            “{invite.note}”
            <cite className="mt-2 block font-sans text-caption leading-ui text-secondary not-italic">
              Note from {first}
            </cite>
          </blockquote>
        )}
        {renderInvitation()}
      </section>
      <TextLink
        className="text-sm leading-normal text-secondary underline-offset-2"
        to="/explore"
      >
        Not now, just let me read
      </TextLink>
    </AuthLayout>
  );
}
