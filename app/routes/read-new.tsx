import { Form } from "../components/form";
import { useState, useEffect } from "react";
import {
  useLoaderData,
  useActionData,
  useFetcher,
  redirect,
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
} from "react-router";
import { api, result, requireViewer } from "../api/http.server";
import { page, mutation } from "../api/forms.server";
import {
  Button,
  Card,
  Field,
  Heading,
  Input,
  Select,
  Stack,
  Status,
  Text,
  Textarea,
} from "../components/ui";
export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => {
    await requireViewer(request);
    return result(api(request).GET("/api/v1/me/hosting"));
  });
export const action = ({ request }: ActionFunctionArgs) =>
  mutation(request, async (f) => {
    const raw = String(f.get("chapter_lines") || "");
    f.delete("chapter_lines");
    for (const title of raw
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean))
      f.append("chapters", title);
    const r = await result(
      api(request).POST("/api/v1/reads", { body: f as never }),
    );
    return redirect("/reads/" + r.slug, 303);
  });
export default function NewRead() {
  const host = useLoaderData<typeof loader>(),
    a = useActionData<typeof action>();
  const lookup = useFetcher<{
    title?: string;
    authors?: string;
    chapters?: string[];
  }>();
  const [book, setBook] = useState({ title: "", authors: "", chapters: "" });
  useEffect(() => {
    if (lookup.data)
      setBook({
        title: lookup.data.title || "",
        authors: lookup.data.authors || "",
        chapters: lookup.data.chapters?.join("\n") || "",
      });
  }, [lookup.data]);
  return (
    <Stack>
      <Heading>Start a read</Heading>
      {host.may_host ? (
        <Card>
          <Form method="post" encType="multipart/form-data">
            <Stack>
              <Field id="isbn" label="ISBN (optional)">
                <Input
                  id="isbn"
                  name="isbn"
                  onBlur={(e) => {
                    if (e.target.value)
                      void lookup.load(
                        "/checks/isbn?value=" +
                          encodeURIComponent(e.target.value),
                      );
                  }}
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
              <Status error>{a && "error" in a ? a.error : null}</Status>
              <Button variant="primary">Start read</Button>
            </Stack>
          </Form>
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
