import { Form } from "../components/form";
import {
  redirect,
  useActionData,
  useLoaderData,
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
  useFetcher,
} from "react-router";
import {
  api,
  result,
  cookie,
  checkOrigin,
  safeNext,
  ApiError,
} from "../api/http.server";
import {
  Card,
  Heading,
  Field,
  Input,
  Select,
  Button,
  Stack,
  Status,
  Text,
} from "../components/ui";
import { Brand } from "../components/shell";
export async function loader({ request }: LoaderFunctionArgs) {
  if (!cookie(request, "kk_at")) throw redirect("/login");
  return {
    next: safeNext(new URL(request.url).searchParams.get("next")),
    colors: await result(api(request).GET("/api/v1/colors")),
  };
}
export async function action({ request }: ActionFunctionArgs) {
  checkOrigin(request);
  const f = await request.formData();
  try {
    await result(
      api(request).POST("/api/v1/me", {
        body: {
          handle: String(f.get("handle") || ""),
          display_name: String(f.get("display_name") || ""),
          color: String(f.get("color") || ""),
        },
      }),
    );
    return redirect(safeNext(f.get("next")), 303);
  } catch (e) {
    if (e instanceof ApiError) return { error: e.message };
    throw e;
  }
}
export default function Onboarding() {
  const { next, colors } = useLoaderData<typeof loader>(),
    a = useActionData<typeof action>(),
    check = useFetcher<{ available?: boolean; message?: string }>();
  return (
    <main id="main" className="mx-auto max-w-center px-4 py-12">
      <Stack>
        <Brand />
        <Card>
          <Form method="post">
            <Stack>
              <Heading>Welcome to kukijar</Heading>
              <input type="hidden" name="next" value={next} />
              <Field id="name" label="Name">
                <Input id="name" name="display_name" required maxLength={80} />
              </Field>
              <Field
                id="handle"
                label="Handle"
                help={
                  check.data?.message ||
                  (check.data?.available ? "Available" : undefined)
                }
              >
                <Input
                  id="handle"
                  name="handle"
                  required
                  pattern="[a-z0-9_]+"
                  onBlur={(e) => {
                    if (e.target.value)
                      void check.load(
                        "/checks/handle?value=" +
                          encodeURIComponent(e.target.value),
                      );
                  }}
                />
              </Field>
              <Field id="color" label="Your color">
                <Select id="color" name="color">
                  {colors.colors?.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </Select>
              </Field>
              <Status error>{a?.error}</Status>
              <Button type="submit" variant="primary">
                Continue to your feed
              </Button>
              <Text muted>
                You can read, follow, react, save and post right away. On
                probation, your kukis reach only your followers at first.
              </Text>
            </Stack>
          </Form>
        </Card>
      </Stack>
    </main>
  );
}
