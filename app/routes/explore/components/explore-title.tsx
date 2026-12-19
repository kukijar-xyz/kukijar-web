import { Heading } from "../../../components/ui";

export function ExploreTitle({ topic }: { topic?: { name?: string } | null }) {
    if (topic) {
        return <Heading className="mb-3.5">{topic.name}</Heading>;
    }

    return <h1 className="sr-only">Explore</h1>;
}
