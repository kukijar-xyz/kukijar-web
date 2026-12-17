import { Layers, BookOpen, ChevronLeft, Rss } from "lucide-react";
import { Link } from "react-router";
import { ProfileHeader } from "../components/profile-header";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { FollowPicker } from "../components/follow-picker";
import { page } from "../api/forms.server";
import { api, appOrigin, result } from "../api/http.server";
import { FollowButton } from "../components/follow-button";
import { PostContent } from "../components/post-content";
import { Activity } from "../components/posts";
import { EmptyState, LinkButton } from "../components/ui";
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
}) => {
  if (!data) {
    return metadata("Profile · kukijar");
  }
  const { profile, url } = data;
  return metadata(
    `${profile.name} (@${profile.handle}) · kukijar`,
    profile.bio || profile.name + " is learning in public on kukijar.",
    url,
    { noindex: profile.indexable === false || !profile.tracks?.length },
  );
};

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
    <div className="profile-page leading-ui text-content">
      {!p.is_me && (
        <Link
          className="profile-back -mt-0.5 mb-1 -ml-1 grid size-11 place-items-center desktop:hidden"
          to="/"
          aria-label="Back to feed"
        >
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
      <div className="profile-tracks grid gap-2.5 desktop:gap-4">
        {!p.tracks?.length && (
          <EmptyState icon={Layers} title="No tracks here yet." />
        )}
        {p.tracks?.map((track) => (
          <article
            className="min-w-0 rounded-tile border border-line bg-card pt-1.5 desktop:rounded-card"
            key={track.id}
          >
            <header className="grid gap-1.5 px-3.5 pt-3 desktop:gap-2 desktop:border-b desktop:border-line-soft desktop:bg-subtle desktop:px-4.5 desktop:pt-4.5 desktop:pb-3.5">
              <div className="hidden h-6 items-center justify-end gap-3 text-secondary desktop:flex">
                <span className="rounded-md bg-card px-2 py-0.5 text-xs leading-ui font-semibold capitalize">
                  {track.status}
                </span>
                <a
                  href={`/@${p.handle}/${track.slug}/rss.xml`}
                  aria-label={`RSS for ${track.title}`}
                >
                  <Rss size={13} />
                </a>
              </div>
              <h2 className="text-base leading-tight font-bold tracking-track desktop:text-xl desktop:leading-tight">
                {track.club && (
                  <span className="profile-club inline-flex items-center gap-1.5 rounded-md border border-line bg-card px-2.25 py-1.25 font-sans text-xs leading-ui font-semibold tracking-normal text-content max-desktop:order-1 desktop:absolute desktop:top-4.5 desktop:left-4.5">
                    <BookOpen size={13} />
                    Book club
                  </span>
                )}
                <Link prefetch="intent" to={`/@${p.handle}/${track.slug}`}>
                  {track.title}
                </Link>
              </h2>
              {!!track.topics?.length && (
                <div className="flex flex-wrap gap-1.5">
                  {track.topics.map((topic) => (
                    <span
                      className="rounded-md bg-soft px-2 text-xs leading-6 font-semibold wrap-anywhere text-body"
                      key={topic}
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              )}
            </header>
            <footer className="grid gap-3 px-3.5 pt-1.5 pb-2.5 desktop:px-4.5 desktop:py-3.5">
              {track.latest_html && (
                <div className="profile-latest hidden max-h-6 items-baseline gap-1 overflow-hidden text-sm leading-ui desktop:flex">
                  <span className="text-secondary">Latest: </span>
                  <PostContent html={track.latest_html} />
                </div>
              )}
              <div className="profile-activity flex items-center gap-0.75 text-xs leading-4.5 text-secondary">
                <Activity
                  weeks={track.activity?.weeks || Array(12).fill(false)}
                />
                <span className="capitalize desktop:hidden">
                  {track.status} ·{" "}
                </span>
                {track.recent_posts ?? 0}{" "}
                {track.recent_posts === 1 ? "kuki" : "kukis"}{" "}
                <span className="max-desktop:hidden">
                  on this track · last 12 weeks
                </span>
              </div>
              {!p.is_me && track.id && (
                <div className="profile-follow">
                  <FollowButton
                    author={p}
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
