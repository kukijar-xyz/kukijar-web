import { BookOpen, ChevronLeft, Rss } from "lucide-react";
import { Link } from "react-router";
import { ProfileHeader } from "../components/profile-header";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { FollowPicker } from "../components/follow-picker";
import { page } from "../api/forms.server";
import { api, appOrigin, result } from "../api/http.server";
import { FollowButton } from "../components/follow-button";
import { PostContent } from "../components/post-content";
import { Activity } from "../components/posts";
import { LinkButton } from "../components/ui";
import { metadata } from "../meta";
import { useViewer } from "./app";

export const loader = ({ request, params }: LoaderFunctionArgs) =>
  page(async () => {
    if (!params.handle?.startsWith("@")) {
      throw new Response("Not found", { status: 404 });
    }

    return {
      profile: await result(
        api(request).GET("/api/v1/users/{handle}", {
          params: { path: { handle: params.handle.slice(1) } },
        }),
      ),
      url: appOrigin(request) + "/" + params.handle,
    };
  });

export const meta = ({
  loaderData: data,
}: {
  loaderData?: Awaited<ReturnType<typeof loader>>;
}) =>
  metadata(
    (data?.profile.name || "Profile") + " · kukijar",
    data?.profile.bio,
    data?.url,
  );

export default function Profile() {
  const { profile: p } = useLoaderData<typeof loader>();
  const me = useViewer();

  function renderFollowAction() {
    if (me) {
      return <FollowPicker profile={p} />;
    }

    return <LinkButton to="/login">Follow</LinkButton>;
  }

  return (
    <div className="profile-page">
      {!p.is_me && (
        <Link className="profile-back" to="/" aria-label="Back to feed">
          <ChevronLeft size={22} />
        </Link>
      )}
      <ProfileHeader profile={p} tab={p.is_me ? "Tracks" : undefined}>
        {!p.is_me && renderFollowAction()}
      </ProfileHeader>
      {!p.is_me && (
        <div className="other-tracks">
          <h2>Tracks</h2>Follow a whole person or just the tracks you care about
        </div>
      )}
      <div className="profile-tracks">
        {p.tracks?.map((track) => (
          <article key={track.id}>
            <header>
              <div className="profile-track-status">
                <span>{track.status}</span>
                <a
                  href={`/@${p.handle}/${track.slug}/rss.xml`}
                  aria-label={`RSS for ${track.title}`}
                >
                  <Rss size={13} />
                </a>
              </div>
              <h2>
                {"club" in track && !!track.club && (
                  <span className="profile-club">
                    <BookOpen size={13} />
                    Book club
                  </span>
                )}
                <Link prefetch="intent" to={`/@${p.handle}/${track.slug}`}>
                  {track.title}
                </Link>
              </h2>
              {!!track.topics?.length && (
                <div className="profile-topics">
                  {track.topics.map((topic) => (
                    <span key={topic}>{topic}</span>
                  ))}
                </div>
              )}
            </header>
            <footer>
              {track.latest_html && (
                <div className="profile-latest">
                  <span>Latest: </span>
                  <PostContent html={track.latest_html} />
                </div>
              )}
              <div className="profile-activity">
                <Activity
                  weeks={track.activity?.weeks || Array(12).fill(false)}
                />
                <span>{track.status} · </span>
                {track.recent_posts ?? 0}{" "}
                {track.recent_posts === 1 ? "kuki" : "kukis"}{" "}
                <span>on this track · last 12 weeks</span>
              </div>
              {!p.is_me && track.id && (
                <div className="profile-follow">
                  <FollowButton
                    id={track.id}
                    following={
                      p.follow?.all || p.follow?.tracks?.includes(track.id)
                    }
                  />
                </div>
              )}
            </footer>
          </article>
        ))}
      </div>
    </div>
  );
}
