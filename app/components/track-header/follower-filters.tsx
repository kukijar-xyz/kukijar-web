export function FollowerFilters({
    total,
    all,
    filter,
    onFilter,
}: {
    total: number;
    // The followers of all the owner's tracks.
    all: number;
    filter: string;
    onFilter: (filter: string) => void;
}) {
    return (
        <div className="follower-filters flex flex-none items-center gap-1.5 overflow-x-auto px-4 my-2.5 desktop:mt-3 desktop:mb-2 desktop:px-5">
            {Object.entries({
                All: total,
                "All your tracks": all,
                "Only this track": total - all,
            }).map(([name, followerCount]) => (
                <button
                    key={name}
                    className="flex-none rounded-[24px] border border-line-strong px-3 py-2.25 font-sans text-caption leading-ui font-medium aria-pressed:border-ink aria-pressed:bg-page desktop:py-1.75"
                    aria-pressed={name === filter}
                    onClick={() => onFilter(name)}
                >
                    {name} <span className="ml-0.75 text-muted">{followerCount}</span>
                </button>
            ))}
        </div>
    );
}
