import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { client } from "../api/client";
import { page } from "../api/forms.server";
import { api, appOrigin, result } from "../api/http.server";
import { ApiButton, ApiForm } from "../components/api-form";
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
export default function Read() {
  const { read: r } = useLoaderData<typeof loader>();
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
      {r.state === "none" && (
        <Card>
          <ApiForm
            submit={(form) =>
              client.POST("/api/v1/reads/{slug}/requests", {
                params: { path: { slug: r.slug! } },
                body: {
                  answer: String(form.get("answer") || ""),
                  track_name: String(form.get("track_name") || ""),
                },
              })
            }
            success="Request sent"
          >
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
              <Button type="submit" variant="primary">
                Ask to join
              </Button>
            </Stack>
          </ApiForm>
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
                <Row>
                  <ApiButton
                    action={() =>
                      client.POST(
                        "/api/v1/reads/{slug}/requests/{user}/approve",
                        {
                          params: { path: { slug: r.slug!, user: q.user_id! } },
                        },
                      )
                    }
                    pending="Approving…"
                    success="Approved"
                  >
                    Approve
                  </ApiButton>
                  <ApiButton
                    action={() =>
                      client.POST(
                        "/api/v1/reads/{slug}/requests/{user}/decline",
                        {
                          params: { path: { slug: r.slug!, user: q.user_id! } },
                        },
                      )
                    }
                    pending="Declining…"
                    success="Declined"
                  >
                    Decline
                  </ApiButton>
                </Row>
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
                    <ApiButton
                      action={() =>
                        client.DELETE("/api/v1/reads/{slug}/members/{user}", {
                          params: { path: { slug: r.slug!, user: p.user_id! } },
                        })
                      }
                      pending="Saving…"
                      success="Saved"
                    >
                      Remove member
                    </ApiButton>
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
              <ApiButton
                action={() =>
                  client.POST("/api/v1/reads/{slug}/end", {
                    params: { path: { slug: r.slug! } },
                  })
                }
                pending="Saving…"
                success="Saved"
              >
                End read
              </ApiButton>
            </Confirm>
          )}
        </>
      )}
      {r.state === "member" && (
        <ApiButton
          action={() =>
            client.POST("/api/v1/reads/{slug}/leave", {
              params: { path: { slug: r.slug! } },
            })
          }
          pending="Saving…"
          success="Saved"
        >
          Leave read
        </ApiButton>
      )}
    </Stack>
  );
}
