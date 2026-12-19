import { TabLink } from "@components/ui";

export function HostTabs({
    path,
    tab,
    count,
}: {
    // The read's page, for example /reads/the-art-of-doing-science.
    path: string;
    tab: "chapters" | "members" | "requests";
    // The number of pending requests.
    count: number;
}) {
    return (
        <nav
            aria-label="Host tools"
            className="flex items-center rounded-xl bg-soft p-1 desktop:gap-6.5 desktop:rounded-none desktop:border-b desktop:border-line desktop:bg-transparent desktop:px-6 desktop:py-0"
        >
            <TabLink
                to={path + "?host=requests"}
                aria-current={tab === "requests" ? "page" : undefined}
            >
                Requests{" "}
                {!!count && (
                    <b className="grid size-5 place-items-center rounded-full bg-ink text-xs leading-normal text-on-ink">
                        {count}
                    </b>
                )}
            </TabLink>
            <TabLink
                to={path + "?host=members"}
                aria-current={tab === "members" ? "page" : undefined}
            >
                Members
            </TabLink>
            <TabLink
                to={path + "/chapters/edit"}
                aria-current={tab === "chapters" ? "page" : undefined}
            >
                Chapters
            </TabLink>
        </nav>
    );
}
