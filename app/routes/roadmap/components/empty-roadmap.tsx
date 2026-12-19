import { ListChecks, Plus } from "lucide-react";
import { LinkButton } from "../../../components/ui";

export function EmptyRoadmap({
    editable,
    edit,
}: {
    editable?: boolean;
    // The path of the roadmap editor.
    edit: string;
}) {
    let emptyTitle = "No roadmap yet.";

    if (editable) {
        emptyTitle = "Plan this track as steps";
    }

    return (
        <section className="roadmap-empty flex flex-col items-center gap-2.5 rounded-card border border-dashed border-line-strong bg-subtle px-5 py-7 text-center dark:border-line-dashed desktop:gap-2 desktop:px-7 desktop:py-8">
            <ListChecks
                className="box-content rounded-full bg-soft p-2.25 text-body"
                size={22}
                aria-hidden
            />
            <h2 className="text-base leading-ui font-bold desktop:text-subtitle">{emptyTitle}</h2>
            {editable && (
                <>
                    <p className="max-w-115 text-sm leading-intro text-muted desktop:leading-excerpt">
                        Each step says what to learn and what to read. Paste them from a doc or an
                        AI chat, then check steps off as you go.
                        <span className="max-desktop:hidden">
                            {" "}
                            Your kukis show up under each step.
                        </span>
                    </p>
                    <LinkButton
                        to={edit}
                        variant="primary"
                        className="mt-1 w-full rounded-input px-0 leading-ui desktop:w-auto desktop:rounded-button desktop:px-3.5 desktop:text-caption"
                    >
                        <Plus size={16} /> Create roadmap
                    </LinkButton>
                    <small className="text-caption text-muted">
                        Optional. A track works fine without one.
                    </small>
                </>
            )}
        </section>
    );
}
