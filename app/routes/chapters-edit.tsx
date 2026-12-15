import { Host } from "../components/host";
import { useState } from "react";
import {
  useLoaderData,
  useNavigate,
  type LoaderFunctionArgs,
} from "react-router";
import { client } from "../api/client";
import { page } from "../api/forms.server";
import { api, requireViewer, result } from "../api/http.server";
import { ApiForm } from "../components/api-form";
import { SortableList } from "../components/sortable-list";
import { Button, Field, Input, Stack, Text } from "../components/ui";
export const loader = ({ request, params }: LoaderFunctionArgs) =>
  page(async () => {
    await requireViewer(request);
    const r = await result(
      api(request).GET("/api/v1/reads/{slug}", {
        params: { path: { slug: params.slug! } },
      }),
    );
    if (r.state !== "host") {
      throw new Response("Not allowed", { status: 403 });
    }
    return r;
  });
export default function ChaptersEdit() {
  const r = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const [chapters, setChapters] = useState(
    () =>
      r.chapter_list?.map((c) => ({
        id: c.id!,
        title: c.title || "",
        open: !!c.open,
      })) || [],
  );
  return (
    <Host read={r}>
      <div className="host-list">
        <Text>Open chapters can’t move or go.</Text>
        <ApiForm
          submit={() =>
            client.PUT("/api/v1/reads/{slug}/chapters", {
              params: { path: { slug: r.slug! } },
              body: {
                chapters: chapters.map((chapter) => ({
                  id: chapter.id.startsWith("new-") ? undefined : chapter.id,
                  title: chapter.title,
                })),
              },
            })
          }
          refresh={false}
          onSuccess={() => navigate("/reads/" + r.slug)}
        >
          <Stack>
            <SortableList
              items={chapters}
              onChange={(next) => {
                if (chapters.some((c, i) => c.open && next[i]?.id !== c.id)) {
                  return;
                }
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
            <Button variant="primary">Save chapters</Button>
          </Stack>
        </ApiForm>
      </div>
    </Host>
  );
}
