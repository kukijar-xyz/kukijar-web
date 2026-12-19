import content from "../../../content/policies.json";

export function RuleDetails({ rule }: { rule: (typeof content.rules)[number] }) {
    if (rule.weights) {
        return (
            <dl className="mt-3 grid gap-1.5 text-sm leading-copy">
                {rule.weights.map(([name, weight]) => (
                    <div className="flex items-center gap-2.5" key={name}>
                        <dt className="w-25 text-content desktop:w-27.5">{name}</dt>
                        <dd className="flex items-center gap-2.5 text-secondary before:h-2.5 before:w-6.5 before:rounded-md before:bg-muted desktop:before:w-12.5">
                            {weight}
                        </dd>
                    </div>
                ))}
            </dl>
        );
    }

    return (
        <ul className="mt-3 grid gap-1.5 text-sm leading-copy text-content">
            {rule.paragraphs.slice(1).map((text) => (
                <li key={text}>{text}</li>
            ))}
        </ul>
    );
}
