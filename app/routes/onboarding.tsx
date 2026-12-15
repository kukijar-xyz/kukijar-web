import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  redirect,
  useLoaderData,
  useNavigate,
  type LoaderFunctionArgs,
} from "react-router";
import { client } from "../api/client";
import { api, cookie, result, safeNext } from "../api/http.server";
import { ApiForm } from "../components/api-form";
import { Brand } from "../components/shell";
import {
  Button,
  Card,
  Field,
  Heading,
  Input,
  Select,
  Stack,
  Text,
} from "../components/ui";
export async function loader({ request }: LoaderFunctionArgs) {
  if (!cookie(request, "kk_at")) {
    throw redirect("/login");
  }
  return {
    next: safeNext(new URL(request.url).searchParams.get("next")),
    colors: await result(api(request).GET("/api/v1/colors")),
  };
}
export default function Onboarding() {
  const { next, colors } = useLoaderData<typeof loader>();
  const [handle, setHandle] = useState("");
  const check = useQuery({
    queryKey: ["handle", handle],
    enabled: Boolean(handle),
    retry: false,
    queryFn: async ({ signal }) => {
      const { data } = await client.GET("/api/v1/handles/{handle}", {
        params: { path: { handle } },
        signal,
      });
      return data!;
    },
  });
  const navigate = useNavigate();
  return (
    <main id="main" className="mx-auto max-w-center px-4 py-12">
      <Stack>
        <Brand />
        <Card>
          <ApiForm
            submit={(form) =>
              client.POST("/api/v1/me", {
                body: {
                  handle: String(form.get("handle") || ""),
                  display_name: String(form.get("display_name") || ""),
                  color: String(form.get("color") || ""),
                },
              })
            }
            refresh={false}
            onSuccess={() => navigate(next)}
            pending="Creating profile…"
          >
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
                  check.error?.message ||
                  (check.isFetching ? "Checking…" : "") ||
                  check.data?.message ||
                  (check.data?.available ? "Available" : undefined)
                }
              >
                <Input
                  id="handle"
                  name="handle"
                  required
                  pattern="[a-z0-9_]+"
                  onBlur={(event) => setHandle(event.target.value)}
                />
              </Field>
              <Field id="color" label="Your color">
                <Select id="color" name="color">
                  {colors.colors?.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </Select>
              </Field>

              <Button type="submit" variant="primary">
                Continue to your feed
              </Button>
              <Text muted>
                You can read, follow, react, save and post right away. On
                probation, your kukis reach only your followers at first.
              </Text>
            </Stack>
          </ApiForm>
        </Card>
      </Stack>
    </main>
  );
}
