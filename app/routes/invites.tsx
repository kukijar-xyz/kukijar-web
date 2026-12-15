import { useState } from "react";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { client } from "../api/client";
import { page } from "../api/forms.server";
import { api, requireViewer, result } from "../api/http.server";
import { ApiButton, ApiForm } from "../components/api-form";
import { date } from "../components/posts";
import {
  Button,
  Card,
  Field,
  Heading,
  Input,
  Row,
  Stack,
  Text,
  Textarea,
  TextLink,
} from "../components/ui";
export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => {
    await requireViewer(request);
    return result(api(request).GET("/api/v1/invites"));
  });
export default function Invites() {
  const d = useLoaderData<typeof loader>();
  const [invite, setInvite] = useState<{ url?: string; code?: string }>();
  return (
    <Stack>
      <Heading>Invite someone</Heading>
      <Text>You have {d.left} invites to give.</Text>
      {invite && (
        <Card>
          <Stack>
            <Heading level={2}>Link ready</Heading>
            <Input aria-label="Invite link" readOnly value={invite?.url} />
            <TextLink to={"/invite/" + invite?.code}>
              Preview what they’ll see
            </TextLink>
          </Stack>
        </Card>
      )}
      {!d.probation && !!d.left ? (
        <Card>
          <ApiForm
            submit={(form) =>
              client.POST("/api/v1/invites", {
                body: {
                  for_name: String(form.get("for_name") || ""),
                  note: String(form.get("note") || ""),
                },
              })
            }
            onSuccess={({ data }) => setInvite(data)}
            pending="Creating link…"
            success="Invite link ready"
          >
            <Stack>
              <Field
                id="for"
                label="Who is it for? (optional)"
                help="Only for you, so you remember who each link went to."
              >
                <Input id="for" name="for_name" maxLength={80} />
              </Field>
              <Field id="note" label="A note for them (optional)">
                <Textarea id="note" name="note" maxLength={280} />
              </Field>
              <Button variant="primary">Create invite link</Button>
              <Text muted>
                Uses 1 of your invites. Works once, for 14 days.
              </Text>
            </Stack>
          </ApiForm>
        </Card>
      ) : (
        <Text>
          {d.probation
            ? "Invites unlock when your probation ends."
            : "No invites left. You earn more when readers value your kukis."}
        </Text>
      )}
      <Heading level={2}>Your invites</Heading>
      {d.invites?.map((i) => (
        <Card key={i.code}>
          <Stack>
            <Row className="justify-between">
              <Text>{i.for_name || "No name"}</Text>
              <Text muted>
                {i.state === "valid"
                  ? "Pending"
                  : i.state === "used"
                    ? "Accepted"
                    : i.state}
              </Text>
            </Row>
            <Text muted>Expires {date(i.expires_at)}</Text>
            {i.state === "valid" && (
              <>
                <Input aria-label="Invite link" readOnly value={i.url} />
                <ApiButton
                  action={() =>
                    client.DELETE("/api/v1/invites/{code}", {
                      params: { path: { code: i.code! } },
                    })
                  }
                  pending="Cancelling…"
                  success="Invite cancelled"
                >
                  Cancel invite
                </ApiButton>
              </>
            )}
            {i.joined && (
              <TextLink to={"/@" + i.joined.handle}>{i.joined.name}</TextLink>
            )}
          </Stack>
        </Card>
      ))}
      <Card>
        <Heading level={2}>Inviting means vouching</Heading>
        <Text>
          Invite people who learn and build in public honestly, in any field.
          They skip probation and start as full members. Their profile shows who
          invited them.
        </Text>
      </Card>
    </Stack>
  );
}
