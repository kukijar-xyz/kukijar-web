import { Pencil } from "lucide-react";
import { Link } from "react-router";
import { RoadmapStep, type Step } from "./roadmap-step";

export function RoadmapPanel({
    steps,
    id,
    editable,
    edit,
    own,
}: {
    steps: Step[];
    // The track id.
    id: string;
    editable?: boolean;
    // The path of the roadmap editor.
    edit: string;
    own?: boolean;
}) {
    const done = steps.filter((step) => step.checked_at).length;
    const first = steps.find((step) => !step.checked_at);

    return (
        <section className="roadmap-panel">
            <header className="flex items-center justify-between">
                <div className="desktop:flex desktop:items-center desktop:gap-3">
                    <h2 className="text-lg leading-ui font-bold">Roadmap</h2>
                    <span>
                        {done} of {steps.length} steps done
                    </span>
                </div>
                {editable && (
                    <Link
                        className="flex min-h-7.5 items-center gap-1.5 text-caption font-semibold max-desktop:text-body desktop:text-sm desktop:leading-ui desktop:font-medium"
                        to={edit}
                    >
                        <Pencil size={14} />
                        Edit<span> roadmap</span>
                    </Link>
                )}
            </header>
            <progress
                className="mt-3 mb-2.5 block h-1.5 w-full appearance-none overflow-hidden rounded-md border-0 bg-soft accent-ink"
                aria-label="Roadmap progress"
                value={done}
                max={steps.length}
            />
            <ol>
                {steps.map((step) => (
                    <RoadmapStep
                        key={step.id}
                        step={step}
                        id={id}
                        editable={editable}
                        own={own}
                        open={step.id === first?.id}
                    />
                ))}
            </ol>
        </section>
    );
}
