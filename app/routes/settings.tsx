import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { client } from "../api/client";
import { page } from "../api/forms.server";
import { api, requireViewer, result } from "../api/http.server";
import type { Me } from "../api/types";
import { ApiButton, ApiForm } from "../components/api-form";
import { Form } from "../components/form";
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
  Text,
  Textarea,
} from "../components/ui";
export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => ({
    me: (await requireViewer(request)) as Me,
    colors: await result(api(request).GET("/api/v1/colors")),
  }));
export default function Settings() {
  const { me, colors } = useLoaderData<typeof loader>();
  return (
    <Stack>
      <Heading>Edit profile</Heading>

      <Card>
        <ApiForm
          submit={(form) =>
            client.PATCH("/api/v1/me", {
              body: {
                display_name: String(form.get("display_name") || ""),
                bio: String(form.get("bio") || ""),
                color: String(form.get("color") || ""),
              },
            })
          }
        >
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
            <Button type="submit" variant="primary">
              Save changes
            </Button>
          </Stack>
        </ApiForm>
      </Card>
      <Card>
        <ApiForm
          submit={(form) => {
            const photo = form.get("photo");
            if (!(photo instanceof File) || !photo.size) {
              throw new Error("Choose a photo first.");
            }
            return client.PUT("/api/v1/me/avatar", { body: form as never });
          }}
          pending="Uploading photo…"
          success="Photo updated"
        >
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
              <Button type="submit">Upload photo</Button>
            </Row>
          </Stack>
        </ApiForm>
        <ApiButton
          action={() => client.DELETE("/api/v1/me/avatar")}
          pending="Removing photo…"
          success="Photo removed"
        >
          Remove photo
        </ApiButton>
      </Card>
      <Card>
        <ApiForm
          submit={(form) =>
            client.PATCH("/api/v1/me", {
              body: { theme: String(form.get("theme")) } as {
                display_name?: string;
              },
            })
          }
          success="Appearance saved"
        >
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
            <Button type="submit">Save appearance</Button>
          </Stack>
        </ApiForm>
      </Card>
      <Form method="post" action="/logout">
        <Button type="submit">Sign out</Button>
      </Form>
    </Stack>
  );
}
