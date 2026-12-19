import content from "../../../content/policies.json";
import { RuleSection } from "./rule-section";

export function HouseRules() {
    return (
        <>
            <aside className="mb-1 grid gap-3.5 rounded-sheet bg-ink px-4.75 py-5.5 desktop:my-3.5 desktop:grid-cols-2 desktop:gap-4 desktop:rounded-panel desktop:px-6">
                <div className="flex gap-3">
                    <span className="text-display leading-none">📚</span>
                    <p>
                        <strong>Every kuki goes in a track.</strong> No random posts.
                    </p>
                </div>
                <div className="flex gap-3">
                    <span className="text-display leading-none">🔬</span>
                    <p>
                        <strong>Show the real work.</strong> Code, a proof, a source, a mistake.
                        Building something? Show what you learned, not just that you launched.
                    </p>
                </div>
                <div className="flex gap-3">
                    <span className="text-display leading-none">🤝</span>
                    <p>
                        <strong>React to the work,</strong> not the person.
                    </p>
                </div>
            </aside>
            {content.rules.map((rule) => (
                <RuleSection key={rule.title} rule={rule} />
            ))}
            <footer className="mt-3 text-sm leading-copy text-secondary">
                🚫 No like counts 🚫 No follower counts 🚫 No algorithm 🚫 No paid reach
            </footer>
        </>
    );
}
