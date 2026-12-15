import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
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
  Button,
  Card,
  Field,
  Heading,
  Input,
  Select,
  Stack,
  Text,
  Textarea,
} from "../components/ui";
export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => {
    await requireViewer(request);
    return result(api(request).GET("/api/v1/me/hosting"));
  });
export default function NewRead() {
  const host = useLoaderData<typeof loader>();
  const [isbn, setIsbn] = useState("");
  const lookup = useQuery({
    queryKey: ["book", isbn],
    enabled: Boolean(isbn),
    retry: false,
    queryFn: async ({ signal }) => {
      const { data } = await client.GET("/api/v1/books/{isbn}", {
        params: { path: { isbn } },
        signal,
      });
      return data!;
    },
  });
  const navigate = useNavigate();
  const [book, setBook] = useState({ title: "", authors: "", chapters: "" });
  useEffect(() => {
    if (lookup.data) {
      setBook((current) => ({
        title: current.title || lookup.data!.title || "",
        authors: current.authors || lookup.data!.authors || "",
        chapters: current.chapters || lookup.data!.chapters?.join("\n") || "",
      }));
    }
  }, [lookup.data]);
  return (
    <Stack>
      <Heading>Start a read</Heading>
      {host.may_host ? (
        <Card>
          <ApiForm
            submit={(form) => {
              const titles = String(form.get("chapter_lines") || "")
                .split("\n")
                .map((title) => title.trim())
                .filter(Boolean);
              form.delete("chapter_lines");
              for (const title of titles) {
                form.append("chapters", title);
              }
              return client.POST("/api/v1/reads", { body: form as never });
            }}
            refresh={false}
            onSuccess={({ data }) => navigate("/reads/" + data!.slug)}
            pending="Creating read…"
          >
            <Stack>
              <Field
                id="isbn"
                label="ISBN (optional)"
                help={
                  lookup.error?.message ||
                  (lookup.isFetching ? "Looking up book…" : undefined)
                }
              >
                <Input
                  id="isbn"
                  name="isbn"
                  onBlur={(event) => setIsbn(event.target.value)}
                />
              </Field>
              <Field id="title" label="Book title">
                <Input
                  id="title"
                  name="title"
                  value={book.title}
                  onChange={(e) => setBook({ ...book, title: e.target.value })}
                  required
                  maxLength={200}
                />
              </Field>
              <Field id="authors" label="Author">
                <Input
                  id="authors"
                  name="authors"
                  value={book.authors}
                  onChange={(e) =>
                    setBook({ ...book, authors: e.target.value })
                  }
                  maxLength={200}
                />
              </Field>
              <Field
                id="chapters"
                label="Chapters"
                help="One chapter title per line, up to 40."
              >
                <Textarea
                  id="chapters"
                  name="chapter_lines"
                  value={book.chapters}
                  onChange={(e) =>
                    setBook({ ...book, chapters: e.target.value })
                  }
                  required
                />
              </Field>
              <Field id="start" label="Start date">
                <Input id="start" name="starts_on" type="date" required />
              </Field>
              <Field id="pace" label="Pace">
                <Select id="pace" name="pace_days">
                  <option value="7">A chapter every week</option>
                  <option value="14">A chapter every two weeks</option>
                </Select>
              </Field>
              <Field id="track" label="Your track name">
                <Input id="track" name="track_name" maxLength={80} required />
              </Field>
              <Field
                id="question"
                label="What will you ask people who want to join?"
              >
                <Textarea
                  id="question"
                  name="question"
                  maxLength={200}
                  required
                />
              </Field>
              <Field id="cover" label="Book cover (optional)">
                <Input id="cover" name="cover" type="file" accept="image/*" />
              </Field>
              <Button variant="primary">Start read</Button>
            </Stack>
          </ApiForm>
        </Card>
      ) : (
        <Text>
          {host.reason === "busy"
            ? "You already host a read."
            : "Hosting opens to full members with Steady or Trusted standing."}
        </Text>
      )}
    </Stack>
  );
}
