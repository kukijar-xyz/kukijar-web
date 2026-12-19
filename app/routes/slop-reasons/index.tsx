import { metadata } from "../../meta";
import { EmptyState } from "../../components/ui";
import { ChevronLeft, LockKeyhole, MessageSquare } from "lucide-react";
import { useState } from "react";
import { Link, useLoaderData, type LoaderFunctionArgs } from "react-router";
import { page } from "../../api/forms.server";
import { api, requireViewer, result } from "../../api/http.server";
import { useViewer } from "../../context";
import { ReasonCard } from "./components/reason-card";
import { foldingRule } from "./utils/folding-rule";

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

    const visible = posts.filter((post) => filter === null || Boolean(post.folded) === filter);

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
                Every reason readers gave when they marked one of your kukis as slop, grouped by
                kuki. Readers stay anonymous. Use it to see what to fix, not who said it.
            </p>
            <p className="px-1 leading-intro text-body desktop:hidden">
                What readers said when they marked your kukis as slop, grouped by kuki. Readers stay
                anonymous.
            </p>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter kukis">
                {filters.map((option) => (
                    <button
                        className="min-h-11 rounded-full border border-line bg-card px-3.25 text-caption leading-ui font-semibold aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-on-ink desktop:min-h-9 desktop:px-3.5"
                        key={option.label}
                        aria-pressed={filter === option.value}
                        onClick={() => setFilter(option.value)}
                    >
                        {option.label} <span className="opacity-75">{option.count}</span>
                    </button>
                ))}
            </div>
            {visible.length === 0 && (
                <EmptyState icon={MessageSquare} role="status" title="No reasons to show." />
            )}
            {visible.map((post) => (
                <ReasonCard key={post.post_id} post={post} />
            ))}
            <footer className="text-xs leading-ui text-muted desktop:text-caption">
                {foldingRule}{" "}
                <Link className="text-content underline" to="/rules#folding">
                    How folding works<span className="max-desktop:hidden"> →</span>
                </Link>
            </footer>
        </div>
    );
}
