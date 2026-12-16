import { ChevronLeft, LockKeyhole } from "lucide-react";
import { useState } from "react";
import { Link, useLoaderData, type LoaderFunctionArgs } from "react-router";
import { page } from "../api/forms.server";
import { api, requireViewer, result } from "../api/http.server";
import { relativeDate } from "../components/posts";
import { PostContent } from "../components/post-content";
import { useViewer } from "./app";
import policies from "../content/policies.json";

const foldingRule = policies.rules.find((rule) => rule.title === "Folding")!
  .paragraphs[0];

export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => {
    await requireViewer(request);

    return result(api(request).GET("/api/v1/me/slop-reasons"));
  });

export default function Reasons() {
  const { posts = [] } = useLoaderData<typeof loader>();
  const me = useViewer();
  const [filter, setFilter] = useState<boolean | null>(null);
  const folded = posts.filter((post) => post.folded).length;
  const filters = [
    { label: "All", value: null, count: posts.length },
    { label: "Folded", value: true, count: folded },
    { label: "Still open", value: false, count: posts.length - folded },
  ];
  const visible = posts.filter(
    (p) => filter === null || Boolean(p.folded) === filter,
  );

  return (
    <div className="reason-page">
      <header>
        <Link to={"/@" + me?.handle} aria-label="Your profile">
          <ChevronLeft size={18} />
          <span>Your profile</span>
        </Link>
        <h1>Slop reasons</h1>
        <small>
          <LockKeyhole size={12} />
          Only you
        </small>
      </header>
      <p>
        Every reason readers gave when they marked one of your kukis as slop,
        grouped by kuki. Readers stay anonymous. Use it to see what to fix, not
        who said it.
      </p>
      <p>
        What readers said when they marked your kukis as slop, grouped by kuki.
        Readers stay anonymous.
      </p>
      <div role="group" aria-label="Filter kukis">
        {filters.map((f) => (
          <button
            key={f.label}
            aria-pressed={filter === f.value}
            onClick={() => setFilter(f.value)}
          >
            {f.label} <span>{f.count}</span>
          </button>
        ))}
      </div>
      {visible.length === 0 && <p role="status">No reasons to show.</p>}
      {visible.map((post) => {
        const count = post.reasons?.length ?? 0;
        const age = relativeDate(post.posted_at);

        return (
          <article key={post.post_id}>
            <div>
              <strong>{post.track_title}</strong> · <span>posted </span>
              {age}
              <span> ago</span>
              <b data-folded={!!post.folded}>
                {post.folded ? "Folded" : "Still open"}
              </b>
            </div>
            <Link to={"/p/" + post.post_id}>
              <PostContent html={post.post_html} />
            </Link>
            <p>
              🗑️ {count} {count === 1 ? "reader" : "readers"} marked this as
              slop
            </p>
            <section>
              {post.reasons?.map((r, i) => (
                <blockquote key={i}>
                  <q>{r.text}</q>
                  <small>A reader · {relativeDate(r.at)}</small>
                </blockquote>
              ))}
            </section>
          </article>
        );
      })}
      <footer>
        {foldingRule}{" "}
        <Link to="/rules#folding">
          How folding works<span> →</span>
        </Link>
      </footer>
    </div>
  );
}
