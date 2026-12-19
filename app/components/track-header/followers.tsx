import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, LockKeyhole, Search, Users, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useState } from "react";
import { client } from "@api/client";
import { Navigation } from "@components/shell/navigation";
import { EmptyState } from "@components/ui";
import { ErrorToast } from "@components/ui/error-toast";
import { FollowerFilters } from "./follower-filters";
import { FollowerRow } from "./follower-row";

export function Followers({ id, title, count }: { id: string; title?: string; count: number }) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [filter, setFilter] = useState("All");
    const [limit, setLimit] = useState(10);

    const { data, error, isPending, refetch } = useQuery({
        queryKey: ["followers", id],
        enabled: open,
        queryFn: async () =>
            (
                await client.GET("/api/v1/tracks/{id}/followers", {
                    params: { path: { id } },
                })
            ).data,
    });

    const total = data?.total ?? count;
    const all = data?.all_tracks ?? 0;
    const heading = total + " " + (total === 1 ? "follower" : "followers");

    const people =
        data?.people?.filter(
            (person) =>
                (filter === "All" || !!person.all_tracks === (filter === "All your tracks")) &&
                (person.name + " @" + person.handle)
                    .toLowerCase()
                    .includes(query.trim().toLowerCase()),
        ) ?? [];

    return (
        <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Trigger className="track-followers">
                <Users size={16} />
                {heading}
                <LockKeyhole size={11} />
            </Dialog.Trigger>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-40 bg-(--bg-list-overlay)" />
                <Dialog.Content className="followers-panel fixed z-41 flex flex-col overflow-hidden bg-card font-sans text-sm leading-ui font-normal max-desktop:inset-0 max-desktop:h-dvh max-desktop:w-full desktop:rounded-2xl">
                    <header className="flex items-center border-b border-line-soft px-4 max-desktop:min-h-16.25 max-desktop:gap-3.5 max-desktop:bg-subtle desktop:justify-between desktop:px-5 desktop:py-3.5">
                        <div>
                            <Dialog.Title className="text-[16px] font-bold desktop:text-[18px]">
                                {heading}
                            </Dialog.Title>
                            <p className="text-[12px] text-secondary desktop:text-caption">
                                of {title}
                            </p>
                        </div>
                        <Dialog.Close className="max-desktop:-order-1" aria-label="Close followers">
                            <X className="max-desktop:hidden" size={18} />
                            <ChevronLeft className="desktop:hidden" />
                        </Dialog.Close>
                    </header>
                    <Dialog.Description className="px-4 pt-3 pb-2.5 text-[12px] text-secondary desktop:px-5 desktop:py-3.5 desktop:text-caption">
                        <LockKeyhole className="mr-1.75 inline" size={13} />
                        Only you see this list and the number.
                        <span className="max-desktop:hidden">
                            {" "}
                            Readers never see follower counts.
                        </span>
                    </Dialog.Description>
                    <label className="mx-4 flex min-h-11 items-center gap-2.5 rounded-[10px] border border-line-strong px-3 text-muted max-desktop:bg-page desktop:mx-5 desktop:min-h-10">
                        <Search size={17} />
                        <input
                            type="search"
                            className="min-w-0 flex-1 text-[16px] text-content desktop:text-label"
                            aria-label="Search followers"
                            placeholder="Search followers"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                        />
                    </label>
                    {error && (
                        <>
                            <ErrorToast title="Couldn’t load followers">{error.message}</ErrorToast>
                            <button onClick={() => void refetch()}>Retry</button>
                        </>
                    )}
                    {!isPending && !error && (
                        <>
                            <FollowerFilters
                                total={total}
                                all={all}
                                filter={filter}
                                onFilter={setFilter}
                            />
                            <div className="follower-list overflow-auto px-4 desktop:px-5">
                                {people.slice(0, limit).map((person) => (
                                    <FollowerRow
                                        key={person.handle}
                                        person={person}
                                        onSelect={() => setOpen(false)}
                                    />
                                ))}
                                {!people.length && (
                                    <EmptyState
                                        icon={Users}
                                        role="status"
                                        title="No followers found."
                                        className="my-2 py-5 desktop:py-6"
                                    />
                                )}
                            </div>
                            <footer className="flex items-center gap-3.5 border-t border-line-soft px-5 py-3 text-[12px] text-muted max-desktop:not-has-[button]:hidden">
                                <span>
                                    Newest first. “All your tracks” means they follow everything you
                                    post. Tap a name to see their profile.
                                </span>
                                {people.length > limit && (
                                    <button
                                        className="flex-none rounded-[10px] border border-line-strong px-3.5 py-2.5 font-semibold"
                                        onClick={() => setLimit(limit + 10)}
                                    >
                                        Show more
                                    </button>
                                )}
                            </footer>
                        </>
                    )}
                    <Navigation mobile />
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
