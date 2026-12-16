import { metadata } from "../meta";
import { EmptyState } from "../components/ui";
import { ChevronLeft, LockKeyhole, MessageSquare } from "lucide-react";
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

export const meta = () => metadata("Slop reasons · kukijar");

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
      <header className="flex flex-wrap items-center gap-3 desktop:gap-y-4">
        <Link
          className="flex w-6.5 items-center gap-1.5 text-sm leading-ui font-medium text-body desktop:w-full"
          to={"/@" + me?.handle}
          aria-label="Your profile"
        >
          <ChevronLeft size={18} />
          <span className="max-desktop:hidden">Your profile</span>
        </Link>
        <h1 className="text-base leading-ui tracking-book desktop:text-title desktop:font-bold">
          Slop reasons
        </h1>
        <small>
          <LockKeyhole size={12} />
          Only you
        </small>
      </header>
      <p className="-mt-1.5 max-desktop:hidden">
        Every reason readers gave when they marked one of your kukis as slop,
        grouped by kuki. Readers stay anonymous. Use it to see what to fix, not
        who said it.
      </p>
      <p className="px-1 leading-intro text-body desktop:hidden">
        What readers said when they marked your kukis as slop, grouped by kuki.
        Readers stay anonymous.
      </p>
      <div
        className="flex flex-wrap gap-1.5"
        role="group"
        aria-label="Filter kukis"
      >
        {filters.map((f) => (
          <button
            className="min-h-11 rounded-full border border-line bg-card px-3.25 text-caption leading-ui font-semibold aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-on-ink desktop:min-h-9 desktop:px-3.5"
            key={f.label}
            aria-pressed={filter === f.value}
            onClick={() => setFilter(f.value)}
          >
            {f.label} <span className="opacity-75">{f.count}</span>
          </button>
        ))}
      </div>
      {visible.length === 0 && (
        <EmptyState
          icon={MessageSquare}
          role="status"
          title="No reasons to show."
        />
      )}
      {visible.map((post) => {
        const count = post.reasons?.length ?? 0;
        const age = relativeDate(post.posted_at);

        return (
          <article
            className="rounded-tile border border-line bg-card px-4 py-3.5 text-caption text-secondary desktop:rounded-card desktop:px-5.5 desktop:pt-4.5"
            key={post.post_id}
          >
            <div className="flex items-center gap-1 max-desktop:text-xs max-desktop:leading-normal max-desktop:font-semibold">
              <strong className="font-semibold">{post.track_title}</strong> ·{" "}
              <span className="max-desktop:hidden">posted </span>
              {age}
              <span className="max-desktop:hidden"> ago</span>
              <b
                className="ml-auto rounded-full border border-line-strong bg-soft px-2 py-0.5 text-xs leading-ui font-semibold whitespace-nowrap desktop:px-2.5 desktop:py-0.75"
                data-folded={!!post.folded}
              >
                {post.folded ? "Folded" : "Still open"}
              </b>
            </div>
            <Link
              className="my-2.5 block underline decoration-line-strong underline-offset-3 desktop:mb-3.25"
              to={"/p/" + post.post_id}
            >
              <PostContent html={post.post_html} />
            </Link>
            <p>
              🗑️ {count} {count === 1 ? "reader" : "readers"} marked this as
              slop
            </p>
            <section className="mt-2.5 grid gap-2 desktop:-mx-5.5 desktop:mt-4.5 desktop:border-t desktop:border-line-soft desktop:px-5.5 desktop:pt-3.5">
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
      <footer className="text-xs leading-ui text-muted desktop:text-caption">
        {foldingRule}{" "}
        <Link className="text-content underline" to="/rules#folding">
          How folding works<span className="max-desktop:hidden"> →</span>
        </Link>
      </footer>
    </div>
  );
}
