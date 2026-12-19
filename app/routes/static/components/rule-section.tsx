import content from "../../../content/policies.json";
import { RuleDetails } from "./rule-details";

export function RuleSection({ rule }: { rule: (typeof content.rules)[number] }) {
    return (
        <section
            className="rounded-sheet border border-line bg-card p-4.5 desktop:rounded-panel desktop:px-5.5"
            id={rule.title.toLowerCase().replaceAll(" ", "-")}
        >
            <h2>
                <span
                    className="grid size-11 place-items-center rounded-xl bg-soft leading-ui font-normal"
                    aria-hidden="true"
                >
                    {rule.icon}
                </span>
                {rule.title}
            </h2>
            <p>{rule.paragraphs[0]}</p>
            <RuleDetails rule={rule} />
            {rule.note && <p className="mt-3 text-sm leading-copy text-secondary">{rule.note}</p>}
            {rule.title === "Leaving probation" && (
                <p className="mt-3 text-sm leading-copy text-secondary">
                    <b className="mr-1 inline-block rounded-card bg-success-bg px-2.5 py-1 leading-help font-semibold text-success">
                        ✓ Full member
                    </b>{" "}
                    3 kukis a day, Explore, and 2 invites.
                </p>
            )}
        </section>
    );
}
