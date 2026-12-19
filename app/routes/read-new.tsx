import { capture } from "../analytics";
import { metadata } from "../meta";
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
import type { Book } from "../api/books.server";
import { client, fetchJSON } from "../api/client";
import { storeBookCover, uploadImage } from "../api/upload";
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

export const meta = () => metadata("Start a book club · kukijar");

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
    queryFn: ({ signal }) =>
      fetchJSON<Book>("/books/" + encodeURIComponent(number), { signal }),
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
          <p role="status" className="book-found flex gap-1.5">
            <Check
              className="mt-0.5 flex-none text-success"
              size={15}
              aria-hidden
            />{" "}
            Found on Open Library. Check the details and fill in any missing
            fields.
          </p>
        )
      );
    }

    return (
      <>
        <p className="flex gap-2 text-caption text-success">
          <Check className="mt-0.5 flex-none" size={15} />
          You can host. Up to {host.cap} members, you included.
        </p>
        <section className="grid grid-cols-1 gap-4 desktop:gap-4.5 desktop:rounded-card desktop:border desktop:border-line desktop:bg-card desktop:px-6 desktop:pt-5 desktop:pb-4">
          <div>
            <label htmlFor="isbn">ISBN</label>
            <div className="mt-1.5 flex items-center gap-2">
              <Input
                className="min-w-0"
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
                className="min-h-12 flex-none border-ink text-ink desktop:min-h-11"
                disabled={!number || lookup.isFetching}
                onClick={findBook}
              >
                {lookup.isFetching ? "Looking up…" : "Look up"}
              </Button>
            </div>
            {renderLookupResult()}
          </div>
          <div className="book-upload flex items-center gap-3.5">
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
              <label
                className="mt-2 inline-flex min-h-11 cursor-pointer items-center rounded-input border border-line-strong bg-card px-3.5 py-2 desktop:inline-block desktop:min-h-0 desktop:border-line desktop:bg-transparent"
                htmlFor="cover"
              >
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
            <h2 className="mb-1.5">Chapters</h2>
            <ChapterFields chapters={chapters} setChapters={setChapters} />
            <p>
              Titles only, in the book’s order. Each member’s track gets these
              chapters as its roadmap steps. You can rename a chapter later, and
              add or move one before it opens.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 desktop:grid-cols-2">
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
            <fieldset className="flex min-w-0 gap-2">
              <legend className="mb-1.5">Pace</legend>
              {[7, 14].map((days) => (
                <label
                  className="grid h-11 flex-1 cursor-pointer place-items-center rounded-input border border-line-strong has-checked:border-ink has-checked:bg-subtle has-checked:inset-ring has-checked:inset-ring-ink max-desktop:text-label!"
                  key={days}
                >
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
              <p className="col-span-full">
                One chapter every {pace === 7 ? "week" : "2 weeks"}. Chapter 1
                opens {dayOfRead(start, 0)}
                {count > 1 &&
                  " and chapter " +
                    count +
                    " opens " +
                    dayOfRead(start, (count - 1) * pace)}
                . The read ends {dayOfRead(start, count * pace)}.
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
              <span className="float-right">{question.length} / 200</span>Only
              you see the answers.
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
          <footer className="chapter-buttons max-desktop:hidden!">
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
      submit={async (form) => {
        const file = form.get("cover");
        form.delete("cover");
        if (cover && file instanceof File) {
          form.set("cover_path", (await uploadImage(file, "cover")).path);
        } else if (lookup.data?.cover_url) {
          // Without Open Library's cover, the read starts with a drawn one.
          const stored = await storeBookCover(lookup.data.isbn).catch(
            () => null,
          );
          if (stored) {
            form.set("cover_path", stored.path);
          }
        }

        return client.POST("/api/v1/reads", { body: form as never });
      }}
      onSuccess={({ data }) => {
        capture("read_started", {
          club_id: data?.id,
          club_slug: data?.slug,
          chapters: data?.chapters,
          pace_days: data?.pace_days,
        });
        return navigate("/reads/" + data!.slug);
      }}
    >
      <header className="max-desktop:sticky max-desktop:top-0 max-desktop:z-2 max-desktop:-mx-4 max-desktop:mb-2 max-desktop:flex max-desktop:min-h-16.25 max-desktop:items-center max-desktop:gap-1 max-desktop:border-b max-desktop:border-line max-desktop:bg-subtle max-desktop:px-2 max-desktop:py-2.5">
        <Link
          className="flex size-11 items-center justify-center desktop:hidden"
          to="/reads"
          aria-label="Cancel"
        >
          <X size={20} />
        </Link>
        <h1 className="text-base leading-ui font-semibold tracking-tight desktop:text-title desktop:font-bold desktop:text-ink">
          Start a read
        </h1>
        {host.may_host && (
          <Button
            className="ml-auto min-h-9 desktop:hidden"
            variant="primary"
            type="submit"
          >
            Start
          </Button>
        )}
      </header>
      <p className="-mt-2.5 text-body">
        <span className="max-desktop:hidden">Pick a book and a pace. </span>
        People ask to join and you approve them. Each member gets a track with
        the chapters as its roadmap and posts kukis chapter by chapter.
      </p>
      {renderForm()}
    </ApiForm>
  );
}
