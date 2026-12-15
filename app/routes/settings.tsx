import { Form } from "../components/form";
import {
  useLoaderData,
  useActionData,
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
} from "react-router";
import { api, result, requireViewer } from "../api/http.server";
import { mutation, value, page } from "../api/forms.server";
import type { Me } from "../api/types";
import {
  Avatar,
  Button,
  Card,
  Field,
  Heading,
  Input,
  Row,
  Select,
  Stack,
  Status,
  Textarea,
  Text,
} from "../components/ui";
export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => ({
    me: (await requireViewer(request)) as Me,
    colors: await result(api(request).GET("/api/v1/colors")),
  }));
export const action = ({ request }: ActionFunctionArgs) =>
  mutation(request, async (f) => {
    const client = api(request),
      intent = value(f, "intent");
    if (intent === "photo") {
      const photo = f.get("photo");
      if (!(photo instanceof File) || photo.size === 0)
        return { error: "Choose a photo first." };
      const form = new FormData();
      form.set("photo", photo);
      await result(client.PUT("/api/v1/me/avatar", { body: form as never }));
    } else if (intent === "remove-photo")
      await result(client.DELETE("/api/v1/me/avatar"));
    else {
      const body =
        intent === "theme"
          ? { theme: value(f, "theme") }
          : {
              display_name: value(f, "display_name"),
              bio: value(f, "bio"),
              color: value(f, "color"),
            };
      await result(
        client.PATCH("/api/v1/me", {
          body: body as { display_name?: string; bio?: string; color?: string },
        }),
      );
    }
    return { saved: true };
  });
export default function Settings() {
  const { me, colors } = useLoaderData<typeof loader>(),
    a = useActionData<typeof action>();
  return (
    <Stack>
      <Heading>Edit profile</Heading>
      <Status error={!!(a && "error" in a)}>
        {a && "error" in a ? a.error : a ? "Saved" : null}
      </Status>
      <Card>
        <Form method="post">
          <Stack>
            <Avatar person={me} size="profile" />
            <Field id="name" label="Name">
              <Input
                id="name"
                name="display_name"
                defaultValue={me.name}
                maxLength={80}
                required
              />
            </Field>
            <Field id="bio" label="Bio">
              <Textarea
                id="bio"
                name="bio"
                defaultValue={me.bio}
                maxLength={280}
              />
            </Field>
            <Field id="color" label="Author color">
              <Select id="color" name="color" defaultValue={me.color}>
                {colors.colors?.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            </Field>
            <Button name="intent" value="profile" variant="primary">
              Save changes
            </Button>
          </Stack>
        </Form>
      </Card>
      <Card>
        <Form method="post" encType="multipart/form-data">
          <Stack>
            <Field id="photo" label="Photo">
              <Input
                id="photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                name="photo"
              />
            </Field>
            <Row>
              <Button name="intent" value="photo">
                Upload photo
              </Button>
              <Button name="intent" value="remove-photo">
                Remove photo
              </Button>
            </Row>
          </Stack>
        </Form>
      </Card>
      <Card>
        <Form method="post">
          <Stack>
            <Heading level={2}>Appearance</Heading>
            <Field id="theme" label="Color mode">
              <Select
                id="theme"
                name="theme"
                defaultValue={me.theme || "system"}
              >
                <option value="light">Light · Warm off-white</option>
                <option value="dark">Dark · Easier at night</option>
                <option value="system">System · Matches your device</option>
              </Select>
            </Field>
            <Text muted>
              A fixed choice applies on every device where you’re signed in.
            </Text>
            <Button name="intent" value="theme">
              Save appearance
            </Button>
          </Stack>
        </Form>
      </Card>
      <Form method="post" action="/logout">
        <Button type="submit">Sign out</Button>
      </Form>
    </Stack>
  );
}
