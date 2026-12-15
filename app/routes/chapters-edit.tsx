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
import {
  ChapterFields,
  dayOfRead,
  type ChapterInput,
} from "../components/chapter-fields";
import { Button } from "../components/ui";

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
  const original =
    r.chapter_list?.map((c) => ({
      id: c.id!,
      title: c.title || "",
      open: !!c.open,
    })) || [];
  const [chapters, setChapters] = useState<ChapterInput[]>(original);

  return (
    <Host read={r}>
      <div className="host-list">
        <p>
          Rename a chapter any time. The new name shows on every member’s track.
          Add, move or delete a chapter until it opens.
        </p>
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
          <ChapterFields
            chapters={chapters}
            setChapters={setChapters}
            start={r.starts_on}
            pace={r.pace_days}
          />
          {r.starts_on && r.pace_days && (
            <p className="chapter-dates">
              Chapter {chapters.length} opens{" "}
              {dayOfRead(r.starts_on, (chapters.length - 1) * r.pace_days)}. The
              read ends{" "}
              {dayOfRead(r.starts_on, chapters.length * r.pace_days - 1)}. New
              chapters go at the end, and the dates move with the order.
            </p>
          )}
          <footer className="chapter-buttons">
            <Button type="button" onClick={() => setChapters(original)}>
              Discard changes
            </Button>
            <Button variant="primary">Save chapters</Button>
          </footer>
        </ApiForm>
      </div>
    </Host>
  );
}
