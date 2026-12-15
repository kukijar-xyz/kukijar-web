import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { page } from "../api/forms.server";
import { api, appOrigin, result } from "../api/http.server";
import {
  Avatar,
  Card,
  Heading,
  LinkButton,
  Row,
  Stack,
  Text,
  TextLink,
} from "../components/ui";
import { metadata } from "../meta";
export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => ({
    reads: await result(api(request).GET("/api/v1/reads")),
    url: appOrigin(request) + "/reads",
  }));
export const meta = ({
  loaderData: data,
}: {
  loaderData?: Awaited<ReturnType<typeof loader>>;
}) =>
  metadata(
    "Reads · kukijar",
    "Read a book together, one chapter at a time.",
    data?.url,
  );
export default function Reads() {
  const { reads } = useLoaderData<typeof loader>();
  return (
    <Stack>
      <Row className="justify-between">
        <Heading>Reads</Heading>
        <LinkButton to="/reads/new">Start a read</LinkButton>
      </Row>
      <Text>Read a book together, one chapter at a time.</Text>
      {(["soon", "underway"] as const).map((k) => (
        <Stack key={k}>
          <Heading level={2}>
            {k === "soon" ? "Starting soon" : "Underway"}
          </Heading>
          {reads[k]?.map((r) => (
            <Card key={r.slug}>
              <Stack>
                <Heading level={2}>
                  <TextLink to={"/reads/" + r.slug}>{r.title}</TextLink>
                </Heading>
                <Text>{r.authors}</Text>
                <Row>
                  <Avatar person={r.host} size="small" />
                  <Text muted>Hosted by {r.host?.name}</Text>
                </Row>
                <Text muted>
                  Starts {r.starts_on} · A chapter every {r.pace_days} days
                </Text>
              </Stack>
            </Card>
          ))}
          {!reads[k]?.length && <Text muted>No reads here yet.</Text>}
        </Stack>
      ))}
    </Stack>
  );
}
