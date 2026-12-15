import { useQuery } from "@tanstack/react-query";
import { Check, ChevronLeft, X } from "lucide-react";
import { useEffect, useState } from "react";
import {
  Link,
  useLoaderData,
  useNavigate,
  type LoaderFunctionArgs,
} from "react-router";
import { client } from "../api/client";
import { page } from "../api/forms.server";
import { api, requireViewer, result } from "../api/http.server";
import { RailSearch } from "../components/shell";
import { ApiForm } from "../components/api-form";
import {
  Button,
  Card,
  Field,
  Avatar,
  Input,
  Stack,
  Textarea,
} from "../components/ui";
export const loader = ({ request, params }: LoaderFunctionArgs) =>
  page(async () => {
    const me = await requireViewer(request);
    const profile = await result(
      api(request).GET("/api/v1/users/{handle}", {
        params: { path: { handle: me.handle! } },
      }),
    );
    const track = params.id
      ? profile.tracks?.find((t) => t.id === params.id)
      : null;
    if (params.id && !track) {
      throw new Response("Not found", { status: 404 });
    }
    return {
      me,
      track,
      topics: await result(api(request).GET("/api/v1/topics")),
    };
  });
function linkFromTitle(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-/, "")
    .slice(0, 60)
    .replace(/-$/, "");
}

export default function TrackForm() {
  const { me, track, topics } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const [title, setTitle] = useState(track?.title || "");
  const [description, setDescription] = useState(track?.description || "");
  const [selected, setSelected] = useState(track?.topics || []);
  const [query, setQuery] = useState("");
  const [custom, setCustom] = useState<string>();
  const slug = track?.slug ?? custom ?? linkFromTitle(title);
  const [checked, setChecked] = useState("");
  useEffect(() => {
    if (track) {
      return;
    }
    const timer = setTimeout(() => setChecked(slug), 300);
    return () => clearTimeout(timer);
  }, [slug, track]);
  const valid = /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug);
  const check = useQuery({
    queryKey: ["slug", me.handle, slug],
    enabled: !track && valid && checked === slug,
    retry: false,
    queryFn: async ({ signal }) =>
      (
        await client.GET("/api/v1/slugs/{slug}", {
          params: { path: { slug } },
          signal,
        })
      ).data,
  });
  const unavailable = check.data?.available === false;
  const checking = !track && valid && (slug !== checked || check.isFetching);
  function linkHelp() {
    if (track) {
      return "The link stays the same when you rename, so shared links and RSS keep working.";
    }
    if (!slug) {
      return "Leave empty to use the track name.";
    }
    if (!valid) {
      return "Use lowercase letters, numbers and single dashes.";
    }
    if (checking) {
      return "Checking…";
    }
    if (check.error) {
      return check.error.message;
    }
    if (unavailable) {
      return check.data?.message || "This link is already taken.";
    }
    if (check.data?.available) {
      return (
        <>
          <Check size={14} /> Available.{" "}
          <span className="desktop:hidden">Fixed once created.</span>
          <span className="hidden desktop:inline">
            Made from the title. It can’t change after you create the track, so
            old links keep working.
          </span>
        </>
      );
    }
    return null;
  }
  const profile = "/@" + me.handle;
  const back = track ? profile + "/" + track.slug : profile;
  const pendingTopic = query.trim().replace(/\s+/g, " ");
  const chosen =
    pendingTopic &&
    !selected.some((t) => t.toLowerCase() === pendingTopic.toLowerCase())
      ? [...selected, pendingTopic]
      : selected;
  const fields = {
    title: title.trim(),
    description: description.trim(),
    topics: chosen,
  };
  const submit = track
    ? () =>
        client.PUT("/api/v1/tracks/{id}", {
          params: { path: { id: track.id! } },
          body: fields,
        })
    : () => client.POST("/api/v1/tracks", { body: { ...fields, slug } });
  const disabled =
    !fields.title ||
    (!track && (checking || unavailable || (!valid && !!slug)));
  const status = track?.status || "active";
  const heading = track ? "Edit track" : "New track";
  const addTopic = () => {
    setSelected(chosen);
    setQuery("");
  };
  return (
    <div className="track-editor">
      <ApiForm
        submit={submit}
        refresh={false}
        pending={track ? "Saving…" : "Creating…"}
        onSuccess={({ data }) => navigate(profile + "/" + data!.slug)}
      >
        <header>
          <Link to={back} aria-label={track?.title || "Your profile"}>
            <ChevronLeft size={20} />
            <span>{track?.title || "Your profile"}</span>
          </Link>
          <h1>{heading}</h1>
          <Button variant="primary" type="submit" disabled={disabled}>
            {track ? "Save" : "Create"}
          </Button>
        </header>
        <p className="track-intro">
          <span className="hidden desktop:inline">
            {track
              ? "Change the name, description or topics. Its kukis and followers stay as they are, and followers aren’t notified."
              : "A track is one thing you’re learning or building. Every kuki you post goes in a track, and readers can follow just this one."}
          </span>
          <span className="desktop:hidden">
            {track
              ? "Its kukis and followers stay as they are. Followers aren’t notified."
              : "One thing you’re learning or building. Every kuki goes in a track, and readers can follow just this one."}
          </span>
        </p>
        <div className="track-fields">
          <Field
            id="title"
            label="What are you learning or building?"
            help={
              track
                ? "Up to 80 characters."
                : "Up to 80 characters. You can rename it later."
            }
          >
            <Input
              id="title"
              name="title"
              required
              maxLength={80}
              value={title}
              aria-describedby="title-help"
              placeholder="e.g. Learning Ottoman Turkish script"
              onChange={(e) => setTitle(e.target.value)}
            />
          </Field>
          <Field
            id="slug"
            label="Link"
            help={
              <span
                aria-live="polite"
                className={
                  unavailable
                    ? "track-unavailable"
                    : check.data?.available
                      ? "track-available"
                      : ""
                }
              >
                {linkHelp()}
              </span>
            }
          >
            <div className="track-slug">
              <span>
                <span className="hidden desktop:inline">kukijar/</span>@
                {me.handle}/
              </span>
              <Input
                id="slug"
                name="slug"
                readOnly={!!track}
                spellCheck={false}
                autoCapitalize="none"
                maxLength={60}
                aria-describedby="slug-help"
                aria-invalid={unavailable || (!valid && !!slug)}
                value={slug}
                onChange={(e) => setCustom(e.target.value)}
              />
            </div>
          </Field>
          <Field
            id="description"
            label={
              <>
                Description <span>(optional)</span>
              </>
            }
            help={
              <span className="track-count">
                <span className="hidden desktop:inline">
                  Shown under the title on your track and in Explore.
                </span>
                <span>{Array.from(description).length}/200</span>
              </span>
            }
          >
            <Textarea
              name="description"
              id="description"
              rows={3}
              maxLength={200}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              aria-describedby="description-help"
              placeholder="What you’re after, and how you’ll show the work."
            />
          </Field>
          <fieldset className="track-topics">
            <legend>
              Topics <span>(up to 3)</span>
            </legend>
            <div>
              {selected.map((topic) => (
                <span key={topic}>
                  {topic}
                  <Button
                    variant="ghost"
                    type="button"
                    aria-label={"Remove " + topic}
                    onClick={() =>
                      setSelected(selected.filter((t) => t !== topic))
                    }
                  >
                    <X size={14} />
                  </Button>
                </span>
              ))}
              {selected.length < 3 && (
                <Input
                  id="topics"
                  name="topics"
                  maxLength={40}
                  value={query}
                  placeholder="Add a topic"
                  aria-label="Add a topic"
                  aria-describedby="topic-help"
                  list="topic-suggestions"
                  autoComplete="off"
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.nativeEvent.isComposing) {
                      return;
                    }
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      addTopic();
                    }
                    if (e.key === "Backspace" && !query) {
                      setSelected(selected.slice(0, -1));
                    }
                  }}
                />
              )}
              <datalist id="topic-suggestions">
                {topics.topics
                  ?.filter((t) => t.name && !selected.includes(t.name))
                  .map((t) => (
                    <option key={t.slug} value={t.name} />
                  ))}
              </datalist>
            </div>
            <p id="topic-help">
              {selected.length === 3 ? (
                <>
                  That’s 3, the most a track can have.
                  <span className="hidden desktop:inline">
                    {" "}
                    Remove one to pick another.
                  </span>
                </>
              ) : (
                "Press Enter or comma to add a topic."
              )}
            </p>
          </fieldset>
          <p className="track-state">
            <span>
              {track ? "Status: " : "Starts as "}
              <strong>{status}</strong>.{" "}
              {track
                ? "Change it from the track page."
                : "Pause or complete it later from the track page."}
            </span>
          </p>
        </div>
        <footer>
          <Link to={back}>Cancel</Link>
          <Button type="submit" variant="primary" disabled={disabled}>
            {track ? "Save changes" : "Create track"}
          </Button>
        </footer>
      </ApiForm>
      <aside aria-label="Preview and tips">
        <RailSearch />
        <Stack>
          <h2 className="rail-label">Preview on your profile</h2>
          <Card>
            <div>
              <Avatar person={me} size="small" />
              <strong>{me.name}</strong>
              <span>{status}</span>
            </div>
            <h3>{title || "Your track name"}</h3>
            {!!selected.length && (
              <div>
                {selected.map((t) => (
                  <span title={t} key={t}>
                    {t}
                  </span>
                ))}
              </div>
            )}
            {description && <p>{description}</p>}
            {!track && <small>No kukis yet</small>}
          </Card>
        </Stack>
        <Card>
          <h3>{track ? "Before you change it" : "What makes a good track"}</h3>
          <p>
            {track
              ? "Keep it about the same subject. For a new subject or project, start a new track so followers can choose."
              : "One thing you’re learning or building, named so a stranger knows what to expect."}
          </p>
          <p>
            {track
              ? "Renaming doesn’t move kukis or followers, and the link stays the same."
              : "Separate tracks for separate subjects and projects. People follow tracks, not you, so they pick only what they care about."}
          </p>
          <p>
            {track
              ? "Topics only affect Explore, never anyone’s feed."
              : "Every kuki goes in a track. Show the real work: code, a proof, a source, a mistake."}
          </p>
        </Card>
        <div className="rail-links">
          <Link to="/rules">House rules</Link> ·{" "}
          <Link to="/privacy">Privacy</Link>
        </div>
      </aside>
    </div>
  );
}
