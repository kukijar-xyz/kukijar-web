import type { Schema } from "@api/types";
import { Card, Heading, LinkButton, Stack, Text, TextLink } from "@components/ui";

export function GuestRail({ topics }: { topics: Schema<"Topic">[] }) {
    return (
        <Stack className="gap-5">
            <Card className="flex flex-col gap-2.5 p-4">
                <h2 className="text-subtitle leading-ui font-bold tracking-book">
                    New to kukijar?
                </h2>
                <Text className="text-sm leading-normal">
                    Reading is free. Sign in to follow just the tracks you want, react and post. New
                    members start on probation, so the feed stays real.
                </Text>
                <LinkButton
                    className="h-11 rounded-full text-label leading-5"
                    to="/login"
                    variant="primary"
                >
                    Sign in
                </LinkButton>
            </Card>
            <nav aria-labelledby="rail-topics" className="flex flex-col gap-0.5">
                <Heading level={2} id="rail-topics" className="rail-label">
                    Topics
                </Heading>
                {topics.map((topic) => (
                    <TextLink
                        key={topic.slug}
                        to={"/t/" + topic.slug}
                        className="flex items-center justify-between gap-3 rounded-xl p-2.5 leading-ui no-underline hover:bg-soft"
                    >
                        <strong className="text-label font-semibold">{topic.name}</strong>
                        <span className="text-caption text-muted">{topic.learners} learning</span>
                    </TextLink>
                ))}
            </nav>
        </Stack>
    );
}
