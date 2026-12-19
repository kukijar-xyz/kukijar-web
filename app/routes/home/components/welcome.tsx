import { Card, LinkButton, Row, Stack, Text, TextLink } from "../../../components/ui";

export function Welcome() {
    return (
        <Card className="feed-welcome rounded-tile p-4 desktop:rounded-card desktop:px-6 desktop:py-5.5">
            <Stack className="gap-2.5 desktop:gap-3">
                <h1 className="text-xl leading-tight font-bold tracking-heading text-action desktop:text-display desktop:leading-welcome">
                    Learn and build in public.
                </h1>
                <Text className="text-sm leading-normal desktop:text-label desktop:leading-intro">
                    Short notes from people doing the work. Follow the tracks you care about, not
                    everything they post.
                </Text>
                <Row className="gap-2.5 max-desktop:block">
                    <LinkButton
                        className="h-11 min-h-10 rounded-touch text-label leading-ui max-desktop:flex desktop:h-10 desktop:min-h-10 desktop:rounded-input desktop:text-sm desktop:leading-5"
                        to="/login"
                        variant="primary"
                    >
                        Sign in to follow
                    </LinkButton>
                    <LinkButton
                        className="h-10 min-h-10 rounded-input border-ink text-action max-desktop:hidden desktop:min-h-10"
                        to="/rules"
                    >
                        How it works
                    </LinkButton>
                </Row>
                <Text
                    muted
                    className="text-xs leading-ui max-desktop:text-center desktop:text-caption desktop:leading-normal"
                >
                    Free to read. Anyone can post: start a track, or{" "}
                    <TextLink to="/reads">join a book club</TextLink>.{" "}
                    <TextLink to="/rules" className="welcome-mobile-rules">
                        How it works
                    </TextLink>
                </Text>
            </Stack>
        </Card>
    );
}
