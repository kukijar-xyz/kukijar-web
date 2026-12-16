import { capture } from "../analytics";
import { authorProperties } from "../api/event-context";
import { metadata } from "../meta";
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
import { EmptyState, Avatar } from "../components/ui";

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

export const meta = () => metadata("Saved · kukijar");

export default function Saved() {
  const { profile, items, next } = useLoaderData<typeof loader>();
  const [removed, setRemoved] = useState<Pick<PostCardData, "id" | "author">>();

  return (
    <div className="profile-page leading-ui text-content">
      <ProfileHeader profile={profile} tab="Saved" />
      {removed && (
        <div role="status">
          Removed from saved{" "}
          <ApiButton
            action={() =>
              client.PUT("/api/v1/posts/{id}/save", {
                params: { path: { id: removed.id! } },
              })
            }
            pending="Restoring…"
            onSuccess={({ data }) => {
              capture("kuki_saved", {
                kuki_id: removed.id,
                ...authorProperties(removed.author, data),
              });
              setRemoved(undefined);
            }}
          >
            Undo
          </ApiButton>
        </div>
      )}
      <div className="profile-library saved-list">
        {items?.map((post) => (
          <article
            className="max-desktop:flex max-desktop:flex-col max-desktop:gap-1.5 max-desktop:rounded-tile max-desktop:border max-desktop:border-line max-desktop:bg-card max-desktop:px-4 max-desktop:pt-3.5 max-desktop:pb-1"
            key={post.id}
          >
            <Link
              className="max-desktop:grid max-desktop:min-w-0 max-desktop:gap-1.5"
              prefetch="intent"
              to={"/p/" + post.id}
            >
              <small className="block">
                <b className="font-semibold text-content desktop:hidden">
                  {post.author?.name} ·{" "}
                </b>
                {post.track?.title}
              </small>
              {post.title && (
                <h2 className="overflow-hidden text-base leading-summary font-bold tracking-book text-ellipsis desktop:mb-0.5 desktop:truncate desktop:leading-5.5">
                  {post.title}
                </h2>
              )}
              <p className="line-clamp-3 text-label leading-normal wrap-anywhere desktop:leading-5.75">
                {post.excerpt}
              </p>
            </Link>
            <footer className="max-desktop:mt-auto max-desktop:justify-between">
              {post.author && (
                <Link
                  className="relative mr-auto hidden items-center gap-2 truncate text-sm leading-ui font-semibold text-content desktop:flex"
                  prefetch="intent"
                  to={"/@" + post.author.handle}
                >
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
                onSuccess={() =>
                  setRemoved({ id: post.id, author: post.author })
                }
              >
                <Bookmark size={16} fill="currentColor" />
              </ApiButton>
            </footer>
          </article>
        ))}
      </div>
      {!items?.length && (
        <EmptyState icon={Bookmark} title="No saved kukis yet." />
      )}
      <Pagination next={next} />
    </div>
  );
}
