import { Bookmark } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { ApiButton } from "../components/api-form";
import { client } from "../api/client";
import { DomUtils, parseDocument } from "htmlparser2";
import type { PostCardData } from "../api/types";
import { ProfileHeader } from "../components/profile-header";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { page } from "../api/forms.server";
import { api, requireViewer, result } from "../api/http.server";
import { relativeDate, Pagination } from "../components/posts";
import { Avatar, Text } from "../components/ui";

export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => {
    const me = await requireViewer(request);
    const [profile, saved] = await Promise.all([
      result(
        api(request).GET("/api/v1/users/{handle}", {
          params: { path: { handle: me.handle! } },
        }),
      ),
      result(
        api(request).GET("/api/v1/me/saved", {
          params: {
            query: {
              cursor:
                new URL(request.url).searchParams.get("cursor") || undefined,
            },
          },
        }),
      ),
    ]);

    return {
      profile,
      next: saved.next,
      items: saved.items?.map(({ html, ...post }: PostCardData) => ({
        ...post,
        excerpt: DomUtils.innerText(parseDocument(html || "").children).trim(),
      })),
    };
  });

export default function Saved() {
  const { profile, items, next } = useLoaderData<typeof loader>();
  const [removed, setRemoved] = useState<string>();

  return (
    <div className="profile-page leading-ui text-content">
      <ProfileHeader profile={profile} tab="Saved" />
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
      <div className="profile-library saved-list">
        {items?.map((post) => (
          <article key={post.id}>
            <Link
              prefetch="intent"
              to={"/p/" + post.id}
              aria-label={
                "Open " + (post.title || "kuki by " + post.author?.name)
              }
            >
              <small>
                <b>{post.author?.name} · </b>
                {post.track?.title}
              </small>
              {post.title && <h2>{post.title}</h2>}
              <p>{post.excerpt}</p>
            </Link>
            <footer>
              {post.author && (
                <Link prefetch="intent" to={"/@" + post.author.handle}>
                  <Avatar person={post.author} size="small" tint />
                  {post.author.name}
                </Link>
              )}
              {post.saved_at && (
                <span>Saved {relativeDate(post.saved_at, "long")}</span>
              )}
              <ApiButton
                variant="ghost"
                aria-pressed="true"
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
      {!items?.length && <Text>No saved kukis yet.</Text>}
      <Pagination next={next} />
    </div>
  );
}
