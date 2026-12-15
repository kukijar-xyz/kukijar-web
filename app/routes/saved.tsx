import { Bookmark } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { ApiButton } from "../components/api-form";
import { client } from "../api/client";
import { PostContent } from "../components/post-content";
import type { PostCardData } from "../api/types";
import { ProfileHeader } from "../components/profile-header";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { page } from "../api/forms.server";
import { api, requireViewer, result } from "../api/http.server";
import { date, Pagination } from "../components/posts";
import { Text } from "../components/ui";
export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => {
    const me = await requireViewer(request);
    return {
      profile: await result(
        api(request).GET("/api/v1/users/{handle}", {
          params: { path: { handle: me.handle! } },
        }),
      ),
      saved: await result(
        api(request).GET("/api/v1/me/saved", {
          params: {
            query: {
              cursor:
                new URL(request.url).searchParams.get("cursor") || undefined,
            },
          },
        }),
      ),
    };
  });
export default function Saved() {
  const { profile, saved } = useLoaderData<typeof loader>();
  const [removed, setRemoved] = useState<string>();
  return (
    <div className="profile-page">
      <ProfileHeader profile={profile} tab="Saved" />
      <p className="profile-private">Only you can see what you save</p>
      {removed && (
        <div role="status">
          Removed from saved{" "}
          <ApiButton
            action={() =>
              client.PUT("/api/v1/posts/{id}/save", {
                params: { path: { id: removed } },
              })
            }
            pending="Restoring…"
            onSuccess={() => setRemoved(undefined)}
          >
            Undo
          </ApiButton>
        </div>
      )}
      <div className="profile-library">
        {saved.items?.map((post: PostCardData) => (
          <article key={post.id}>
            <Link
              to={"/p/" + post.id}
              aria-label={
                "Open " + (post.title || "kuki by " + post.author?.name)
              }
            >
              <small>
                <b>{post.author?.name}</b> · {post.track?.title}
              </small>
              {post.title && <h2>{post.title}</h2>}
            </Link>
            <div className="saved-preview">
              <PostContent html={post.html} />
            </div>
            <footer>
              Saved {date(post.saved_at)}
              <ApiButton
                variant="ghost"
                aria-label="Remove from saved"
                action={() =>
                  client.DELETE("/api/v1/posts/{id}/save", {
                    params: { path: { id: post.id! } },
                  })
                }
                pending="Removing…"
                onSuccess={() => setRemoved(post.id)}
              >
                <Bookmark size={16} fill="currentColor" />
              </ApiButton>
            </footer>
          </article>
        ))}
      </div>
      {!saved.items?.length && <Text>No saved kukis yet.</Text>}
      <Pagination next={saved.next} />
    </div>
  );
}
