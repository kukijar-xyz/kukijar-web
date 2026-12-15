import { Plus, Rss } from "lucide-react";
import { Link } from "react-router";
import { ProfileHeader } from "../components/profile-header";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { client } from "../api/client";
import { page } from "../api/forms.server";
import { api, appOrigin, result } from "../api/http.server";
import { ApiForm } from "../components/api-form";
import { PostContent } from "../components/post-content";
import { Activity } from "../components/posts";
import { Button, Checkbox, Dialog, LinkButton, Stack } from "../components/ui";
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
  return (
    <div className="profile-page">
      <ProfileHeader profile={p} tab={p.is_me ? "Tracks" : undefined}>
        {!p.is_me &&
          (me ? (
            <Dialog
              sheet
              title={"Follow " + p.name}
              trigger={<Button>Follow</Button>}
            >
              <ApiForm
                submit={(form) =>
                  client.PUT("/api/v1/users/{handle}/follows", {
                    params: { path: { handle: p.handle! } },
                    body: {
                      all: form.has("all"),
                      tracks: form.getAll("tracks").map(String),
                    },
                  })
                }
              >
                <Stack>
                  <Checkbox
                    name="all"
                    label="All followed tracks"
                    defaultChecked={p.follow?.all}
                  />
                  {p.tracks?.map((t) => (
                    <Checkbox
                      key={t.id}
                      name="tracks"
                      value={t.id}
                      label={t.title || ""}
                      defaultChecked={p.follow?.tracks?.includes(t.id || "")}
                    />
                  ))}
                  <Button type="submit" variant="primary">
                    Save
                  </Button>
                </Stack>
              </ApiForm>
            </Dialog>
          ) : (
            <LinkButton to="/login">Follow</LinkButton>
          ))}
      </ProfileHeader>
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
                <Link to={`/@${p.handle}/${track.slug}`}>{track.title}</Link>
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
                {track.recent_posts ?? 0} kukis{" "}
                <span>on this track · last 12 weeks</span>
              </div>
            </footer>
          </article>
        ))}
      </div>
      {p.is_me && (
        <Link to="/tracks/new" className="profile-add">
          <Plus size={15} />
          New track
        </Link>
      )}
    </div>
  );
}
