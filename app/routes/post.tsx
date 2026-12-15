import { ChevronLeft, Ellipsis, Pencil, Trash2, Check } from "lucide-react";
import {
  Link,
  useLoaderData,
  useNavigate,
  type LoaderFunctionArgs,
} from "react-router";
import { page } from "../api/forms.server";
import { api, appOrigin, result } from "../api/http.server";
import type { ThreadData } from "../api/types";
import { client } from "../api/client";
import { ApiButton } from "../components/api-form";
import { useViewer } from "./app";
import { PostContent } from "../components/post-content";
import { ReactBar, date, relativeDate } from "../components/posts";
import {
  Avatar,
  Button,
  Card,
  Dialog,
  Menu,
  MenuItem,
  LinkButton,
  Row,
  Stack,
  Text,
  TextLink,
} from "../components/ui";
import { metadata } from "../meta";
export const loader = ({ request, params }: LoaderFunctionArgs) =>
  page(async () => ({
    post: (await result(
      api(request).GET("/api/v1/posts/{id}", {
        params: { path: { id: params.id! } },
      }),
    )) as ThreadData,
    url: appOrigin(request) + new URL(request.url).pathname,
  }));
export const meta = ({
  loaderData: data,
}: {
  loaderData?: Awaited<ReturnType<typeof loader>>;
}) =>
  metadata(
    (data?.post.title || "Kuki") + " · kukijar",
    "A kuki by " + (data?.post.author?.name || ""),
    data?.url,
  );
export default function Post() {
  const { post: p } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const me = useViewer();
  const track = "/@" + p.author?.handle + "/" + p.track?.slug;
  const age = relativeDate(p.created_at);
  const followParams = { path: { id: p.track?.id || "" } };
  return (
    <Stack className="reader">
      <Link to="/" className="reader-back">
        ← Back to feed
      </Link>
      <article>
        <header>
          <div className="reader-track">
            <Link to="/" aria-label="Back to feed">
              <ChevronLeft size={22} />
            </Link>
            <Link to={track}>{p.track?.title}</Link>
            {p.number != null && <span>kuki {p.number} on this track</span>}
            {p.own ? (
              <Menu
                trigger={
                  <Button variant="ghost" aria-label="More kuki options">
                    <Ellipsis size={22} />
                  </Button>
                }
              >
                <MenuItem
                  onSelect={() => void navigate("/p/" + p.id + "/edit")}
                >
                  <Pencil size={16} /> Edit kuki
                </MenuItem>
                <MenuItem
                  onSelect={() => void navigate("/p/" + p.id + "/delete")}
                >
                  <Trash2 size={16} /> Delete kuki
                </MenuItem>
              </Menu>
            ) : (
              p.track?.id && (
                <div className="reader-follow">
                  {!me ? (
                    <LinkButton
                      to={"/login?next=" + encodeURIComponent("/p/" + p.id)}
                    >
                      Follow
                    </LinkButton>
                  ) : p.following ? (
                    <ApiButton
                      aria-label="Unfollow track"
                      aria-pressed
                      variant="secondary"
                      pending="Unfollowing…"
                      action={() =>
                        client.DELETE("/api/v1/tracks/{id}/follow", {
                          params: followParams,
                        })
                      }
                    >
                      <Check size={14} /> Following
                    </ApiButton>
                  ) : (
                    <ApiButton
                      variant="primary"
                      pending="Following…"
                      action={() =>
                        client.PUT("/api/v1/tracks/{id}/follow", {
                          params: followParams,
                        })
                      }
                    >
                      Follow
                    </ApiButton>
                  )}
                </div>
              )
            )}
          </div>
          {p.title && <h1>{p.title}</h1>}
          <div className="reader-author">
            <Avatar person={p.author} />
            <div>
              <Link to={"/@" + p.author?.handle}>{p.author?.name}</Link>
              <div>
                @{p.author?.handle}{" "}
                {age && (
                  <>
                    ·{" "}
                    <time title={date(p.created_at)} dateTime={p.created_at}>
                      {age}
                    </time>
                  </>
                )}{" "}
                {p.read_minutes != null && <>· {p.read_minutes} min read</>}
              </div>
            </div>
          </div>
        </header>
        <div className="reader-chunks">
          {p.chunks?.map((ch) => (
            <section key={ch.position}>
              <PostContent html={ch.html} />
            </section>
          ))}
        </div>
        <ReactBar post={p}>
          {p.own && p.reactors && (
            <Dialog
              sheet
              title="Reactions"
              description="Only you see who reacted and how many. Slop stays anonymous."
              trigger={<Button>See who reacted</Button>}
            >
              <Stack>
                <Text>{p.reactors.total} positive reactions</Text>
                {p.reactors.people?.map((r, i) => (
                  <Row key={i}>
                    <Avatar person={r} />
                    <TextLink to={"/@" + r.handle}>{r.name}</TextLink>
                    <Text muted>{r.kind}</Text>
                  </Row>
                ))}
              </Stack>
            </Dialog>
          )}
        </ReactBar>
      </article>
      {p.slop_reasons?.map((r, i) => (
        <Card key={i}>
          <Text>{r.text}</Text>
        </Card>
      ))}
      {(p.prev || p.next) && (
        <nav aria-label="More in this track">
          {p.prev && (
            <Link to={"/p/" + p.prev.id}>
              <span>← Previous in track</span>
              {p.prev.excerpt}
            </Link>
          )}
          {p.next && (
            <Link to={"/p/" + p.next.id}>
              <span>Next in track →</span>
              {p.next.excerpt}
            </Link>
          )}
        </nav>
      )}
    </Stack>
  );
}
