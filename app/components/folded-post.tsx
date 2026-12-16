import { ChevronLeft, FoldVertical, LockKeyhole, Pencil } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { client } from "../api/client";
import type { ThreadData } from "../api/types";
import { ApiButton } from "./api-form";
import { PostContent } from "./post-content";
import { relativeDate } from "./posts";
import { Avatar, LinkButton } from "./ui";

export function FoldedPost({ post }: { post: ThreadData }) {
  const [requested, setRequested] = useState(false);
  const profile = "/@" + post.author?.handle;

  return (
    <div className="fold-page">
      <Link to={profile + "/" + post.track?.slug}>
        <ChevronLeft size={18} />
        {post.track?.title}
      </Link>
      <section className="fold-info">
        <div className="fold-heading">
          <span>
            <FoldVertical size={16} />
          </span>
          <h1>Readers folded this kuki</h1>
          <small>
            <LockKeyhole size={12} />
            Only you
          </small>
        </div>
        <p>
          It stays in your track
          <span className="desktop-detail">
            {" "}
            and on your profile. In feeds it shows collapsed, and it’s left out
            of Explore and topic pages
          </span>
          <span className="mobile-detail">
            , collapsed in feeds and left out of Explore
          </span>
          . Nothing is deleted.
        </p>
        {!!post.slop_reasons?.length && (
          <div className="contents desktop:grid desktop:gap-2.5">
            <h2>What readers said</h2>
            <div>
              {post.slop_reasons.map((reason, i) => (
                <blockquote key={i}>
                  <q>{reason.text}</q>
                  <small>A reader · {relativeDate(reason.at)}</small>
                </blockquote>
              ))}
            </div>
            <small className="text-xs leading-ui text-muted desktop:text-caption">
              Readers who sent reasons stay anonymous to you.
            </small>
          </div>
        )}
        <div className="contents desktop:grid desktop:gap-1.5">
          <h2 className="desktop-detail">How it opens again</h2>
          <p>
            Edit it to show your own work
            <span className="desktop-detail">
              : code you wrote, a mistake you made, a source you read
            </span>
            . After an edit it opens in your followers’ feeds again, and new
            reactions decide whether it stays open.
          </p>
        </div>
        <footer>
          <LinkButton variant="primary" to={"/p/" + post.id + "/edit"}>
            <Pencil size={14} /> Edit kuki
          </LinkButton>
          <ApiButton
            disabled={requested}
            pending="Requesting review…"
            refresh={false}
            onSuccess={() => setRequested(true)}
            action={() =>
              client.POST("/api/v1/posts/{id}/review", {
                params: { path: { id: post.id! } },
              })
            }
          >
            {requested ? "Review requested" : "Ask a moderator to look"}
          </ApiButton>
        </footer>
        <small>
          A fold lowers your trust a little.{" "}
          <Link to={profile}>See your standing</Link>
        </small>
      </section>
      <article>
        <div>
          <Avatar person={post.author} tint />
          <strong>{post.author?.name}</strong> · {relativeDate(post.created_at)}
          <b>Folded</b>
        </div>
        {post.title && <h2>{post.title}</h2>}
        {post.chunks?.map((chunk) => (
          <section key={chunk.position}>
            <PostContent html={chunk.html} />
          </section>
        ))}
      </article>
    </div>
  );
}
