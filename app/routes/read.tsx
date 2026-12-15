import { Form } from "../components/form";
import {
  useLoaderData,
  useActionData,
  redirect,
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
} from "react-router";
import { api, result, appOrigin } from "../api/http.server";
import { page, mutation, value } from "../api/forms.server";
import {
  Avatar,
  Button,
  Card,
  Confirm,
  Field,
  Heading,
  Input,
  LinkButton,
  Row,
  Stack,
  Status,
  Text,
  Textarea,
  TextLink,
} from "../components/ui";
import { metadata } from "../meta";
export const loader = ({ request, params }: LoaderFunctionArgs) =>
  page(async () => ({
    read: await result(
      api(request).GET("/api/v1/reads/{slug}", {
        params: { path: { slug: params.slug! } },
      }),
    ),
    url: appOrigin(request) + "/reads/" + params.slug,
  }));
export const meta = ({
  loaderData: data,
}: {
  loaderData?: Awaited<ReturnType<typeof loader>>;
}) =>
  metadata(
    (data?.read.title || "Read") + " · kukijar",
    "Read together, one chapter at a time.",
    data?.url,
  );
export const action = ({ request, params }: ActionFunctionArgs) =>
  mutation(request, async (f) => {
    const client = api(request),
      slug = params.slug!,
      user = value(f, "user"),
      intent = value(f, "intent");
    switch (intent) {
      case "join":
        await result(
          client.POST("/api/v1/reads/{slug}/requests", {
            params: { path: { slug } },
            body: {
              answer: value(f, "answer"),
              track_name: value(f, "track_name"),
            },
          }),
        );
        break;
      case "approve":
        await result(
          client.POST("/api/v1/reads/{slug}/requests/{user}/approve", {
            params: { path: { slug, user } },
          }),
        );
        break;
      case "decline":
        await result(
          client.POST("/api/v1/reads/{slug}/requests/{user}/decline", {
            params: { path: { slug, user } },
          }),
        );
        break;
      case "remove":
        await result(
          client.DELETE("/api/v1/reads/{slug}/members/{user}", {
            params: { path: { slug, user } },
          }),
        );
        break;
      case "leave":
        await result(
          client.POST("/api/v1/reads/{slug}/leave", {
            params: { path: { slug } },
          }),
        );
        break;
      case "end":
        await result(
          client.POST("/api/v1/reads/{slug}/end", {
            params: { path: { slug } },
          }),
        );
        break;
      default:
        throw new Response("Unknown action", { status: 400 });
    }
    return redirect("/reads/" + slug, 303);
  });
export default function Read() {
  const { read: r } = useLoaderData<typeof loader>(),
    a = useActionData<typeof action>();
  return (
    <Stack>
      <Heading>{r.title}</Heading>
      <Text>{r.authors}</Text>
      {r.host && (
        <Row>
          <Avatar person={r.host} />
          <TextLink to={"/@" + r.host.handle}>Hosted by {r.host.name}</TextLink>
        </Row>
      )}
      <Text muted>
        Starts {r.starts_on} · A chapter every {r.pace_days} days
      </Text>
      <Status error>{a && "error" in a ? a.error : null}</Status>
      {r.state === "none" && (
        <Card>
          <Form method="post">
            <Stack>
              <Heading level={2}>Join this read</Heading>
              <Field
                id="answer"
                label={r.question || "Why would you like to join?"}
              >
                <Textarea id="answer" name="answer" maxLength={1000} required />
              </Field>
              <Field id="track" label="Your track name">
                <Input id="track" name="track_name" maxLength={80} required />
              </Field>
              <Button name="intent" value="join" variant="primary">
                Ask to join
              </Button>
            </Stack>
          </Form>
        </Card>
      )}
      {r.state === "pending" && <Text>Your request is with the host.</Text>}
      {r.state === "full" && <Text>This read is full.</Text>}
      {r.ended && <Text>This read has ended.</Text>}
      <Heading level={2}>Chapters</Heading>
      {r.chapter_list?.map((c) => (
        <Card key={c.id}>
          <TextLink to={"/reads/" + r.slug + "/" + c.n}>{c.title}</TextLink>
          <Text muted>{c.open ? "Open now" : "Opens " + c.opens_on}</Text>
        </Card>
      ))}
      {r.state === "host" && (
        <>
          <Heading level={2}>Host tools</Heading>
          <LinkButton to={"/reads/" + r.slug + "/chapters/edit"}>
            Edit chapters
          </LinkButton>
          <Heading level={2}>Requests</Heading>
          {r.requests?.map((q) => (
            <Card key={q.user_id}>
              <Stack>
                <TextLink to={"/@" + q.handle}>{q.name}</TextLink>
                <Text>{q.answer}</Text>
                {q.again && <Text muted>A second decline is final.</Text>}
                <Form method="post">
                  <input type="hidden" name="user" value={q.user_id} />
                  <Row>
                    <Button name="intent" value="approve">
                      Approve
                    </Button>
                    <Button name="intent" value="decline">
                      Decline
                    </Button>
                  </Row>
                </Form>
              </Stack>
            </Card>
          ))}
          <Heading level={2}>Members</Heading>
          {r.people?.map((p) => (
            <Card key={p.user_id}>
              <Row className="justify-between">
                <TextLink to={"/@" + p.handle}>{p.name}</TextLink>
                {!p.host && (
                  <Confirm
                    title={"Remove " + p.name + "?"}
                    description="Their kukis stay on their track. They lose access to this read."
                    trigger={<Button>Remove</Button>}
                  >
                    <Form method="post">
                      <input type="hidden" name="user" value={p.user_id} />
                      <Button name="intent" value="remove" variant="danger">
                        Remove member
                      </Button>
                    </Form>
                  </Confirm>
                )}
              </Row>
            </Card>
          ))}
          {!r.ended && (
            <Confirm
              title="End the read early?"
              description="No more chapters will open. Existing kukis stay readable."
              trigger={<Button>End read</Button>}
            >
              <Form method="post">
                <Button name="intent" value="end" variant="danger">
                  End read
                </Button>
              </Form>
            </Confirm>
          )}
        </>
      )}
      {r.state === "member" && (
        <Form method="post">
          <Button name="intent" value="leave">
            Leave read
          </Button>
        </Form>
      )}
    </Stack>
  );
}
