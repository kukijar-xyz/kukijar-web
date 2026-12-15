import {
  useLoaderData,
  useNavigate,
  Link,
  type LoaderFunctionArgs,
} from "react-router";
import { page } from "../api/forms.server";
import { api, result, viewer } from "../api/http.server";
import { client } from "../api/client";
import { ApiButton } from "../components/api-form";
import { Brand } from "../components/shell";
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
    const profile =
      handle && invite.state === "valid"
        ? await api(request).GET("/api/v1/users/{handle}", {
            params: { path: { handle } },
          })
        : null;
    return {
      invite,
      tracks: profile?.data?.tracks?.slice(0, 2),
      me: await viewer(request),
    };
  });
export default function Invite() {
  const { invite, me, tracks } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const first = invite.inviter?.name?.split(" ")[0];
  return (
    <main id="main" className="sign-in invitation">
      <Brand />
      <section>
        <Avatar person={invite.inviter} />
        <h1>
          {invite.inviter?.name} invited you to learn and build in public on
          kukijar
        </h1>
        {!!tracks?.length && (
          <p className="inviter-tracks">
            {first} is working on{" "}
            {tracks.map((track, i) => (
              <span key={track.id}>
                {i > 0 && " and "}
                <TextLink to={`/@${invite.inviter?.handle}/${track.slug}`}>
                  {track.title}
                </TextLink>
              </span>
            ))}
          </p>
        )}
        {invite.note && (
          <blockquote>
            “{invite.note}”<cite>Note from {first}</cite>
          </blockquote>
        )}
        {invite.state === "valid" ? (
          <>
            <div className="invite-benefits">
              <h2>What this invite gives you</h2>
              <div>
                <span>✍️</span>
                <p>
                  <strong>Start as a full member</strong>You skip probation.
                  Your kukis show in feeds, on Explore and on topic pages from
                  the first one.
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
            <details>
              <summary>The house rules (3)</summary>
              <ol>
                <li>Every kuki goes in a track.</li>
                <li>Show the real work.</li>
                <li>React to the work, not the person.</li>
              </ol>
              <TextLink to="/rules">Read the full house rules</TextLink>
            </details>
            {me ? (
              <ApiButton
                action={() =>
                  client.POST("/api/v1/invites/{code}/accept", {
                    params: { path: { code: invite.code! } },
                  })
                }
                refresh={false}
                pending="Accepting…"
                onSuccess={() => navigate("/tracks/new")}
                variant="primary"
              >
                Accept invite and start a track
              </ApiButton>
            ) : (
              <>
                <h2>Accept and create your account</h2>
                <Providers next={"/invite/" + invite.code} />
              </>
            )}
            <small>
              Single-use invite
              {invite.expires_at &&
                " · expires on " +
                  new Date(invite.expires_at).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "long",
                    timeZone: "UTC",
                  })}{" "}
              · accepting means you agree to the house rules
            </small>
          </>
        ) : (
          <>
            <p>
              This invitation is {invite.state}. You can still sign in without
              an invite and start on probation.
            </p>
            <LinkButton to="/login">Sign in without an invite</LinkButton>
          </>
        )}
      </section>
      <TextLink to="/explore">Not now, just let me read</TextLink>
    </main>
  );
}
