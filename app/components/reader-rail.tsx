import { JarMark } from "./shell";
import { Rss } from "lucide-react";
import { Link } from "react-router";
import type { ThreadData } from "../api/types";
import { FollowButton } from "./follow-button";
import { authorColor } from "./ui/colors";
import { contrastInk } from "./ui";

export function ReaderRail({
  post,
  excerpt,
}: {
  post: ThreadData;
  excerpt: string;
}) {
  const { author, track, topic } = post;
  if (!track) {
    return null;
  }

  const path = "/@" + author?.handle + "/" + track.slug;
  const color = authorColor(author?.color);

  return (
    <div className="reader-rail">
      <section className="reader-about">
        <h2>
          <Link prefetch="intent" to={path}>
            {track.title}
          </Link>
        </h2>
        {track.description && <p>{track.description}</p>}
        <div>
          {track.status && (
            <span data-status={track.status}>{track.status}</span>
          )}
          {post.total != null && (
            <span>
              {post.total} {post.total === 1 ? "kuki" : "kukis"} on this track
              {track.cadence && " · " + track.cadence}
            </span>
          )}
        </div>
        <footer>
          {!post.own && track.id && (
            <FollowButton id={track.id} following={post.following} />
          )}
          <a href={path + "/rss.xml"} aria-label="RSS feed for this track">
            <Rss size={15} />
          </a>
        </footer>
      </section>
      <section className="share-preview">
        <h3>Share card preview</h3>
        <div style={{ background: color, color: contrastInk(color) }}>
          <small>
            {track.title}
            {post.number != null && " · #" + post.number}
          </small>
          <div>
            {post.title && <strong>{post.title}</strong>}
            {excerpt && <p>{excerpt}</p>}
          </div>
          <footer>
            <span>@{author?.handle}</span>
            <b>
              <JarMark size={15} />
              kukijar
            </b>
          </footer>
        </div>
        <p>Shown on LinkedIn and X. Links back here.</p>
      </section>
      {topic?.slug && !!topic.others && (
        <section className="reader-topic">
          <strong>{topic.others}</strong> others are learning {topic.name}.{" "}
          <Link to={"/t/" + topic.slug}>See their tracks →</Link>
        </section>
      )}
    </div>
  );
}
