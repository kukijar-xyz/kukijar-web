import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import content from "../content/policies.json";
import { Card, Heading, Stack, Text } from "../components/ui";
import { metadata } from "../meta";
import { appOrigin } from "../api/http.server";
export function loader({ request }: LoaderFunctionArgs) {
  const kind =
    new URL(request.url).pathname === "/privacy" ? "privacy" : "rules";
  return {
    kind,
    title: kind === "privacy" ? "Privacy" : "House rules",
    url: appOrigin(request) + "/" + kind,
  };
}
export const meta = ({
  loaderData: data,
}: {
  loaderData?: ReturnType<typeof loader>;
}) =>
  metadata(
    (data?.title || "kukijar") + " · kukijar",
    "How kukijar works.",
    data?.url,
  );
export default function Policy() {
  const { kind, title } = useLoaderData<typeof loader>();
  return (
    <Stack>
      <Heading>{title}</Heading>
      <Text>
        {kind === "privacy"
          ? "Last updated December 11, 2026"
          : "How kukijar works, in two minutes."}
      </Text>
      {kind === "rules" && (
        <Card>
          <Stack>
            <Text>Every kuki goes in a track. No random posts.</Text>
            <Text>Show the real work. Code, a proof, a source, a mistake.</Text>
            <Text>
              Building something? Show what you learned, not just that you
              launched.
            </Text>
            <Text>React to the work, not the person.</Text>
          </Stack>
        </Card>
      )}
      {content[kind as keyof typeof content].map((s, i) => (
        <Card key={i}>
          <Stack>
            {s.title && <Heading level={2}>{s.title}</Heading>}
            {s.paragraphs.map((text, j) => (
              <Text key={j}>{text}</Text>
            ))}
          </Stack>
        </Card>
      ))}
    </Stack>
  );
}
