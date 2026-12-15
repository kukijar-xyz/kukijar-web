import { Form } from "../components/form";
import {
  useLoaderData,
  useActionData,
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
} from "react-router";
import { api, result, requireViewer } from "../api/http.server";
import { page, mutation, value } from "../api/forms.server";
import {
  Button,
  Card,
  Field,
  Heading,
  Input,
  Row,
  Stack,
  Status,
  Textarea,
  Text,
  TextLink,
} from "../components/ui";
import { date } from "../components/posts";
export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => {
    await requireViewer(request);
    return result(api(request).GET("/api/v1/invites"));
  });
export const action = ({ request }: ActionFunctionArgs) =>
  mutation(request, async (f) => {
    if (value(f, "intent") === "cancel") {
      await result(
        api(request).DELETE("/api/v1/invites/{code}", {
          params: { path: { code: value(f, "code") } },
        }),
      );
      return { cancelled: true };
    }
    return {
      invite: await result(
        api(request).POST("/api/v1/invites", {
          body: { for_name: value(f, "for_name"), note: value(f, "note") },
        }),
      ),
    };
  });
export default function Invites() {
  const d = useLoaderData<typeof loader>(),
    a = useActionData<typeof action>();
  return (
    <Stack>
      <Heading>Invite someone</Heading>
      <Text>You have {d.left} invites to give.</Text>
      <Status error>{a && "error" in a ? a.error : null}</Status>
      {a && "invite" in a && (
        <Card>
          <Stack>
            <Heading level={2}>Link ready</Heading>
            <Input aria-label="Invite link" readOnly value={a.invite?.url} />
            <TextLink to={"/invite/" + a.invite?.code}>
              Preview what they’ll see
            </TextLink>
          </Stack>
        </Card>
      )}
      {!d.probation && !!d.left ? (
        <Card>
          <Form method="post">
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
          </Form>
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
                <Form method="post">
                  <input type="hidden" name="code" value={i.code} />
                  <Button name="intent" value="cancel">
                    Cancel invite
                  </Button>
                </Form>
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
