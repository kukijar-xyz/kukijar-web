import { Form } from "../components/form";
import { useState } from "react";
import {
  useLoaderData,
  useActionData,
  redirect,
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
} from "react-router";
import { api, result, requireViewer } from "../api/http.server";
import { mutation, page } from "../api/forms.server";
import {
  Button,
  Field,
  Heading,
  Input,
  Stack,
  Status,
  Text,
} from "../components/ui";
import { SortableList } from "../components/sortable-list";
export const loader = ({ request, params }: LoaderFunctionArgs) =>
  page(async () => {
    await requireViewer(request);
    const r = await result(
      api(request).GET("/api/v1/reads/{slug}", {
        params: { path: { slug: params.slug! } },
      }),
    );
    if (r.state !== "host") throw new Response("Not allowed", { status: 403 });
    return r;
  });
export const action = ({ request, params }: ActionFunctionArgs) =>
  mutation(request, async (f) => {
    const ids = f.getAll("id").map(String),
      titles = f.getAll("title").map(String);
    await result(
      api(request).PUT("/api/v1/reads/{slug}/chapters", {
        params: { path: { slug: params.slug! } },
        body: {
          chapters: ids.map((id, i) => ({
            id: id.startsWith("new-") ? undefined : id,
            title: titles[i],
          })),
        },
      }),
    );
    return redirect("/reads/" + params.slug, 303);
  });
export default function ChaptersEdit() {
  const r = useLoaderData<typeof loader>(),
    a = useActionData<typeof action>();
  const [chapters, setChapters] = useState(
    () =>
      r.chapter_list?.map((c) => ({
        id: c.id!,
        title: c.title || "",
        open: !!c.open,
      })) || [],
  );
  return (
    <Stack>
      <Heading>Edit chapters</Heading>
      <Text>Open chapters can’t move or go.</Text>
      <Form method="post">
        <Stack>
          <SortableList
            items={chapters}
            onChange={(next) => {
              if (chapters.some((c, i) => c.open && next[i]?.id !== c.id))
                return;
              setChapters(next);
            }}
          >
            {(c, i) => (
              <Stack>
                <input type="hidden" name="id" value={c.id} />
                <Field id={c.id} label={"Chapter " + (i + 1)}>
                  <Input
                    id={c.id}
                    name="title"
                    value={c.title}
                    maxLength={80}
                    required
                    onChange={(e) =>
                      setChapters(
                        chapters.map((x) =>
                          x.id === c.id ? { ...x, title: e.target.value } : x,
                        ),
                      )
                    }
                  />
                </Field>
                <Button
                  type="button"
                  disabled={c.open}
                  onClick={() =>
                    setChapters(chapters.filter((x) => x.id !== c.id))
                  }
                >
                  Remove
                </Button>
              </Stack>
            )}
          </SortableList>
          <Button
            type="button"
            disabled={chapters.length >= 40}
            onClick={() =>
              setChapters([
                ...chapters,
                { id: "new-" + crypto.randomUUID(), title: "", open: false },
              ])
            }
          >
            Add chapter
          </Button>
          <Status error>{a && "error" in a ? a.error : null}</Status>
          <Button variant="primary">Save chapters</Button>
        </Stack>
      </Form>
    </Stack>
  );
}
