import { ErrorToast } from "../components/ui/error-toast";
import { useQuery } from "@tanstack/react-query";
import { Check, X } from "lucide-react";
import { useState, useEffect } from "react";
import {
  Link,
  useLoaderData,
  useNavigate,
  type LoaderFunctionArgs,
} from "react-router";
import { client } from "../api/client";
import { page } from "../api/forms.server";
import { api, requireViewer, result } from "../api/http.server";
import { ApiForm } from "../components/api-form";
import { BookCover } from "../components/book-cover";
import {
  ChapterFields,
  dayOfRead,
  type ChapterInput,
} from "../components/chapter-fields";
import { Topics } from "../components/topics";
import { Button, Field, Input, LinkButton } from "../components/ui";

export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => {
    await requireViewer(request);
    const [host, topics] = await Promise.all([
      result(api(request).GET("/api/v1/me/hosting")),
      result(api(request).GET("/api/v1/topics")),
    ]);

    return { host, topics: topics.topics };
  });

export default function NewRead() {
  const { host, topics } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const [isbn, setIsbn] = useState("");
  const [title, setTitle] = useState("");
  const [authors, setAuthors] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [coverError, setCoverError] = useState(0);
  const [cover, setCover] = useState("");
  const [question, setQuestion] = useState(
    "What do you want to get out of this book?",
  );
  const [chapters, setChapters] = useState<ChapterInput[]>([
    { id: "first", title: "" },
  ]);
  const [start, setStart] = useState("");
  const [pace, setPace] = useState(7);
  const number = isbn.replace(/[ -]/g, "");
  const lookup = useQuery({
    queryKey: ["book", number],
    enabled: false,
    retry: false,
    queryFn: async ({ signal }) =>
      (
        await client.GET("/api/v1/books/{isbn}", {
          params: { path: { isbn: number } },
          signal,
        })
      ).data,
  });

  async function findBook() {
    const { data, error } = await lookup.refetch();
    if (!data || error) {
      return;
    }

    setTitle((current) => current || data.title || "");
    setAuthors((current) => current || data.authors || "");
    if (data.chapters?.length) {
      const found = data.chapters
        .slice(0, 40)
        .map((title, index) => ({ id: String(index), title }));
      setChapters((current) => {
        if (current.some((c) => c.title.trim())) {
          return current;
        }

        return found;
      });
    }
  }
  useEffect(
    () => () => {
      if (cover) {
        URL.revokeObjectURL(cover);
      }
    },
    [cover],
  );
  const image = cover || lookup.data?.cover_url;
  const count = chapters.length;

  function renderForm() {
    if (!host.may_host) {
      return (
        <p>
          {host.reason === "busy"
            ? "You already host a read."
            : "Hosting opens to full members with Steady or Trusted standing."}
        </p>
      );
    }

    function renderLookupResult() {
      if (lookup.error) {
        return (
          <ErrorToast
            key={lookup.errorUpdatedAt}
            title="Couldn’t look up the book"
          >
            {lookup.error.message}
          </ErrorToast>
        );
      }

      return (
        lookup.data && (
          <p role="status" className="book-found">
            <Check size={15} aria-hidden /> Found on Open Library. Check the
            details and fill in any missing fields.
          </p>
        )
      );
    }

    return (
      <>
        <p className="can-host">
          <Check size={15} />
          You can host. Up to {host.cap} members, you included.
        </p>
        <section>
          <div>
            <label htmlFor="isbn">ISBN</label>
            <div className="isbn">
              <Input
                id="isbn"
                name="isbn"
                value={isbn}
                readOnly={lookup.isFetching}
                onChange={(e) => setIsbn(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (number) {
                      void findBook();
                    }
                  }
                }}
              />
              <Button
                type="button"
                disabled={!number || lookup.isFetching}
                onClick={findBook}
              >
                {lookup.isFetching ? "Looking up…" : "Look up"}
              </Button>
            </div>
            {renderLookupResult()}
          </div>
          <div className="book-upload">
            <BookCover book={{ title, cover_url: image }} />
            <div>
              <strong>Cover</strong>
              {!image && (
                <p>
                  No cover found, so we draw one from the title. You can upload
                  the real one.
                </p>
              )}
              {coverError > 0 && (
                <ErrorToast key={coverError} title="Couldn’t add the cover">
                  Choose a cover up to 5 MB.
                </ErrorToast>
              )}
              <label htmlFor="cover">
                {cover ? "Change cover" : "Upload a cover"}
              </label>
              <input
                id="cover"
                type="file"
                className="sr-only"
                name="cover"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file && file.size > 5 * 1024 * 1024) {
                    e.target.value = "";
                    setCover("");
                    setCoverError((count) => count + 1);
                    return;
                  }

                  setCoverError(0);
                  setCover(file ? URL.createObjectURL(file) : "");
                }}
              />
            </div>
          </div>
          <Field id="title" label="Title">
            <Input
              id="title"
              name="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength={200}
            />
          </Field>
          <Field id="authors" label="Authors">
            <Input
              id="authors"
              name="authors"
              value={authors}
              onChange={(e) => setAuthors(e.target.value)}
              maxLength={200}
            />
          </Field>
          <div>
            <h2>Chapters</h2>
            <ChapterFields chapters={chapters} setChapters={setChapters} />
            <p>
              Titles only, in the book’s order. Each member’s track gets these
              chapters as its roadmap steps. You can rename a chapter later, and
              add or move one before it opens.
            </p>
          </div>
          <div className="book-pace">
            <Field id="start" label="Starts">
              <Input
                id="start"
                type="date"
                name="starts_on"
                required
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </Field>
            <fieldset>
              <legend>Pace</legend>
              {[7, 14].map((days) => (
                <label key={days}>
                  <input
                    className="sr-only"
                    type="radio"
                    name="pace_days"
                    value={days}
                    checked={pace === days}
                    onChange={() => setPace(days)}
                  />
                  {days === 7 ? "Every week" : "Every 2 weeks"}
                </label>
              ))}
            </fieldset>
            {start && (
              <p>
                One chapter every {pace === 7 ? "week" : "2 weeks"}. Chapter 1
                opens {dayOfRead(start, 0)}
                {count > 1 &&
                  " and chapter " +
                    count +
                    " opens " +
                    dayOfRead(start, (count - 1) * pace)}
                . The read ends {dayOfRead(start, count * pace - 1)}.
              </p>
            )}
          </div>
          <div>
            <Field id="question" label="Question for people who ask to join">
              <Input
                id="question"
                name="question"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                required
                maxLength={200}
              />
            </Field>
            <p>
              <span>{question.length} / 200</span>Only you see the answers.
            </p>
          </div>
          <Topics
            selected={selected}
            setSelected={setSelected}
            topics={topics}
            help="Club kukis show in these topics, in feeds and in search."
          />
          <Field
            id="track"
            label="Your track name"
            help="You read too. Your kukis go on this track, like every member’s."
          >
            <Input id="track" name="track_name" required maxLength={80} />
          </Field>
          <footer className="chapter-buttons">
            <LinkButton to="/reads">Cancel</LinkButton>
            <Button variant="primary" type="submit">
              Start the read
            </Button>
          </footer>
        </section>
      </>
    );
  }

  return (
    <ApiForm
      className="new-read"
      refresh={false}
      pending="Starting read…"
      submit={(form) => {
        if (!cover) {
          form.delete("cover");
        }

        return client.POST("/api/v1/reads", { body: form as never });
      }}
      onSuccess={({ data }) => navigate("/reads/" + data!.slug)}
    >
      <header>
        <Link to="/reads" aria-label="Cancel">
          <X size={20} />
        </Link>
        <h1>Start a read</h1>
        {host.may_host && (
          <Button variant="primary" type="submit">
            Start
          </Button>
        )}
      </header>
      <p>
        <span>Pick a book and a pace. </span>People ask to join and you approve
        them. Each member gets a track with the chapters as its roadmap and
        posts kukis chapter by chapter.
      </p>
      {renderForm()}
    </ApiForm>
  );
}
