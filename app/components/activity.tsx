import { Row } from "./ui";

export function Activity({ weeks = [] }: { weeks?: boolean[] }) {
    return (
        <Row
            className="gap-1"
            role="img"
            aria-label={"Posted in " + weeks.filter(Boolean).length + " of the last 12 weeks"}
        >
            {weeks.map((active, index) => (
                <span
                    key={index}
                    className={
                        active ? "size-2 rounded-xs bg-success" : "size-2 rounded-xs bg-soft"
                    }
                />
            ))}
        </Row>
    );
}
