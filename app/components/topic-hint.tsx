export function TopicHint({ full }: { full: boolean }) {
    if (full) {
        return (
            <>
                That’s 3, the most a track can have.
                <span className="hidden desktop:inline"> Remove one to pick another.</span>
            </>
        );
    }

    return "Press Enter or comma to add a topic.";
}
