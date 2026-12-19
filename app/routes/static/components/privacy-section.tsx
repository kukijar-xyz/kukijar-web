import content from "../../../content/policies.json";

export function PrivacySection({ section }: { section: (typeof content.privacy)[number] }) {
    return (
        <section className="rounded-sheet border border-line bg-card px-4.75 py-4.5 desktop:rounded-panel desktop:px-6.5 desktop:py-5">
            <h2>{section.title}</h2>
            {section.paragraphs.length === 1 ? (
                <p>{section.paragraphs[0]}</p>
            ) : (
                <ul className="list-disc space-y-2.5 pl-5">
                    {section.paragraphs.map((text) => {
                        let end;

                        if (section.title === "What we collect") {
                            end = text.indexOf(".") + 1;
                        } else {
                            end = 0;
                        }

                        return (
                            <li key={text}>
                                {end > 0 && <strong>{text.slice(0, end)}</strong>}
                                {text.slice(end)}
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}
