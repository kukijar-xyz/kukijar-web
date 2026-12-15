import { Form } from "../components/form";
import {
  useLoaderData,
  useActionData,
  redirect,
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
} from "react-router";
import { api, result, appOrigin } from "../api/http.server";
import { mutation, page, value } from "../api/forms.server";
import {
  Avatar,
  Button,
  Card,
  Checkbox,
  Chip,
  Dialog,
  Heading,
  LinkButton,
  Row,
  Stack,
  Status,
  Tabs,
  Text,
  TextLink,
} from "../components/ui";
import { Activity } from "../components/posts";
import { PostContent } from "../components/post-content";
import { useViewer } from "./app";
import { metadata } from "../meta";
export const loader = ({ request, params }: LoaderFunctionArgs) =>
  page(async () => {
    if (!params.handle?.startsWith("@"))
      throw new Response("Not found", { status: 404 });
    return {
      profile: await result(
        api(request).GET("/api/v1/users/{handle}", {
          params: { path: { handle: params.handle.slice(1) } },
        }),
      ),
      url: appOrigin(request) + "/" + params.handle,
    };
  });
export const action = ({ request, params }: ActionFunctionArgs) =>
  mutation(request, async (f) => {
    await result(
      api(request).PUT("/api/v1/users/{handle}/follows", {
        params: { path: { handle: params.handle!.slice(1) } },
        body: {
          all: value(f, "all") === "on",
          tracks: f.getAll("tracks").map(String),
        },
      }),
    );
    return redirect("/" + params.handle, 303);
  });
export const meta = ({
  loaderData: data,
}: {
  loaderData?: Awaited<ReturnType<typeof loader>>;
}) =>
  metadata(
    (data?.profile.name || "Profile") + " · kukijar",
    data?.profile.bio,
    data?.url,
  );
export default function Profile() {
  const { profile: p } = useLoaderData<typeof loader>();
  const me = useViewer();
  const a = useActionData<typeof action>();
  return (
    <Stack>
      <Row className="justify-between">
        <Avatar person={p} size="profile" />
        {p.is_me ? (
          <LinkButton to="/settings/profile" size="small">
            Edit profile
          </LinkButton>
        ) : me ? (
          <Dialog
            sheet
            title={"Follow " + p.name}
            trigger={<Button>Follow</Button>}
          >
            <Form method="post">
              <Stack>
                <Checkbox
                  name="all"
                  label="All followed tracks"
                  defaultChecked={p.follow?.all}
                />
                {p.tracks?.map((t) => (
                  <Checkbox
                    key={t.id}
                    name="tracks"
                    value={t.id}
                    label={t.title || ""}
                    defaultChecked={p.follow?.tracks?.includes(t.id || "")}
                  />
                ))}
                <Button type="submit" variant="primary">
                  Save
                </Button>
              </Stack>
            </Form>
          </Dialog>
        ) : (
          <LinkButton to="/login">Follow</LinkButton>
        )}
      </Row>
      <Row>
        <Heading>{p.name}</Heading>
        <Text muted>@{p.handle}</Text>
      </Row>
      <Text>{p.bio}</Text>
      {p.invited_by && (
        <Text muted>
          Invited by{" "}
          <TextLink to={"/@" + p.invited_by.handle}>
            {p.invited_by.name}
          </TextLink>
        </Text>
      )}
      <Status error>{a && "error" in a ? a.error : null}</Status>
      {p.is_me && me?.standing && (
        <Card>
          <Row>
            <Text muted>Only you</Text>
            <Chip>{me.standing.probation ? "Probation" : "Full member"}</Chip>
            <Chip>{me.standing.trust}</Chip>
            <Chip>
              {me.standing.posts_left}/{me.standing.posts_limit} today
            </Chip>
            <TextLink to="/invites">
              {me.standing.invites_left} invites
            </TextLink>
            <TextLink to="/rules" aria-label="How standing works">
              ?
            </TextLink>
          </Row>
        </Card>
      )}
      {p.is_me && (
        <Tabs
          value="tracks"
          items={[
            { value: "tracks", label: "Tracks", to: "/@" + p.handle },
            { value: "saved", label: "Saved", to: "/saved" },
            { value: "drafts", label: "Drafts", to: "/drafts" },
          ]}
        />
      )}{" "}
      {p.is_me && <LinkButton to="/tracks/new">New track</LinkButton>}
      {p.tracks?.map((t) => (
        <Card key={t.id}>
          <Stack>
            <Heading level={2}>
              <TextLink to={`/@${p.handle}/${t.slug}`}>{t.title}</TextLink>
            </Heading>
            <Text>{t.description}</Text>
            <Row>
              <Chip>{t.status}</Chip>
              <Activity weeks={t.activity?.weeks} />
            </Row>
            <PostContent html={t.latest_html} />
          </Stack>
        </Card>
      ))}
    </Stack>
  );
}
