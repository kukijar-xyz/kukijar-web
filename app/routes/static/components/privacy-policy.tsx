import content from "../../../content/policies.json";
import { PrivacySection } from "./privacy-section";

export function PrivacyPolicy() {
    return (
        <>
            <aside className="rounded-sheet bg-ink px-4.75 py-4.5 text-base leading-normal font-medium text-on-ink desktop:rounded-panel desktop:px-6.5 desktop:py-5 desktop:text-lg desktop:leading-normal">
                We collect only what we need to run kukijar. We don’t sell your data or show ads.
            </aside>
            {content.privacy.map((section) => (
                <PrivacySection key={section.title} section={section} />
            ))}
        </>
    );
}
