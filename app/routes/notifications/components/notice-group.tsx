import type { ReactNode } from "react";
import type { Notice } from "@routes/notifications/utils/excerpts";
import { NoticeRow } from "./notice-row";
import { TrustNotice } from "./trust-notice";

export function NoticeGroup({
    isNew,
    items,
    firstLoaded,
    children,
}: {
    isNew: boolean;
    items: Notice[];
    // The first row of the last "Show older" page gets the focus.
    firstLoaded?: string;
    children?: ReactNode;
}) {
    return (
        <section>
            <h2 className="mb-2.5 pl-1 text-xs leading-ui font-semibold tracking-eyebrow text-muted uppercase desktop:pl-0 desktop:text-caption">
                {isNew ? (
                    <>
                        New
                        <span className="max-desktop:hidden">{" since your last visit"}</span>
                    </>
                ) : (
                    "Earlier"
                )}
            </h2>
            <div className="overflow-hidden rounded-card border border-line bg-card">
                <ul>
                    {items.map((notice) => {
                        // Moves focus to the first loaded row, so "Show older" can unmount.
                        const focus = notice.id === firstLoaded;

                        if (notice.kind === "trust_level" && notice.trust) {
                            return <TrustNotice key={notice.id} item={notice} focus={focus} />;
                        }

                        return (
                            <NoticeRow
                                key={notice.id}
                                notice={notice}
                                isNew={isNew}
                                focus={focus}
                            />
                        );
                    })}
                </ul>
                {children}
            </div>
        </section>
    );
}
