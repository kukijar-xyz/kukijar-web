import {
  ArrowLeft,
  Bell,
  BookOpen,
  Bookmark,
  Home,
  PenLine,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigation } from "react-router";
import type { Me, Schema } from "../api/types";
import { Form } from "./form";
import {
  Avatar,
  Button,
  Card,
  Heading,
  Input,
  LinkButton,
  Row,
  Stack,
  Text,
  TextLink,
  cn,
} from "./ui";

export function Brand() {
  return (
    <Link
      to="/"
      className="flex items-center gap-2 text-ink"
      aria-label="kukijar home"
    >
      <svg
        width="32"
        height="32"
        viewBox="0 0 100 100"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M29 7h42a5 5 0 015 5v8H24v-8a5 5 0 015-5ZM28 25h44v9c12 6 17 15 17 29v17a13 13 0 01-13 13H24A13 13 0 0111 80V63c0-14 5-23 17-29Z" />
        <path
          fill="var(--bg-page)"
          d="M64 44a22 22 0 10 8 29 11 11 0 01-8-18 9 9 0 01-8-9Z"
        />
        <path d="M34 54h7v7h-7zm12 18h7v7h-7z" />
      </svg>
      <span className="text-2xl font-extrabold tracking-tighter">kukijar</span>
    </Link>
  );
}
type Props = {
  me: Me | null;
  following?: Schema<"FollowedTrack">[];
  topics?: Schema<"Topic">[];
  aside?: ReactNode;
  children: ReactNode;
};
export function Shell({
  me,
  following = [],
  topics = [],
  aside,
  children,
}: Props) {
  const { pathname, search } = useLocation();
  const navigation = useNavigation();
  const nav = [
    { to: "/", label: "Feed", icon: Home },
    { to: "/explore", label: "Explore", icon: Search },
    { to: "/notifications", label: "Notifications", icon: Bell },
    { to: "/reads", label: "Reads", icon: BookOpen },
    { to: "/saved", label: "Saved", icon: Bookmark },
    { to: "/@" + me?.handle, label: "Profile", icon: null },
  ];
  const active = (to: string) =>
    pathname === to ||
    (to === "/explore" && pathname.startsWith("/t/")) ||
    (to === "/@" + me?.handle && pathname === "/drafts");
  const roots = [
    "/",
    "/explore",
    "/notifications",
    "/reads",
    "/@" + me?.handle,
  ];
  const item = (n: (typeof nav)[number], mobile = false) => (
    <Link
      key={n.to}
      to={n.to}
      prefetch={n.to === "/notifications" ? "none" : "intent"}
      viewTransition
      aria-label={
        n.label === "Notifications" &&
        me?.unread &&
        pathname !== "/notifications"
          ? "Notifications, new since your last visit"
          : n.label === "Reads"
            ? "Reads (book clubs)"
            : n.label
      }
      aria-current={active(n.to) ? "page" : undefined}
      className={cn(
        "relative flex min-h-12 items-center gap-3 rounded-xl px-3 hover:bg-soft",
        active(n.to) ? "font-bold text-ink" : "font-medium text-content",
        mobile ? "flex-1 justify-center px-1" : "text-lg",
      )}
    >
      {n.icon ? (
        <n.icon
          size={26}
          strokeWidth={active(n.to) ? 2.6 : 1.7}
          aria-hidden="true"
        />
      ) : (
        <Avatar person={me!} size="small" />
      )}
      {n.label === "Notifications" &&
        me?.unread &&
        pathname !== "/notifications" && (
          <span
            className="absolute top-2 left-7 size-2 rounded-full bg-ink"
            aria-hidden="true"
          />
        )}
      {!mobile && <span className="hidden wide:inline">{n.label}</span>}
    </Link>
  );
  return (
    <>
      <div
        role="banner"
        className="border-b border-line bg-subtle p-3 desktop:hidden"
      >
        <Row className="justify-between">
          {roots.includes(pathname) ? (
            <Brand />
          ) : (
            <TextLink to="/">
              <ArrowLeft aria-label="Back to feed" />
            </TextLink>
          )}
          <Row>
            {!me ? (
              <>
                <LinkButton to="/explore" variant="ghost" aria-label="Explore">
                  <Search size={20} />
                </LinkButton>
                <LinkButton to="/login" variant="primary">
                  Sign in
                </LinkButton>
              </>
            ) : (
              <LinkButton
                to="/following"
                variant="ghost"
                aria-label="Manage what you follow"
              >
                <SlidersHorizontal size={20} />
              </LinkButton>
            )}
          </Row>
        </Row>
      </div>
      <div className="mx-auto grid max-w-shell grid-cols-1 items-start gap-7 px-4 desktop:grid-cols-[64px_minmax(0,600px)] desktop:justify-center wide:grid-cols-[220px_minmax(0,600px)] full:grid-cols-[minmax(160px,240px)_minmax(0,600px)_minmax(220px,300px)]">
        <header className="sticky top-0 hidden max-h-dvh flex-col gap-2 overflow-auto py-5 desktop:flex">
          <div className="mb-4 overflow-hidden wide:px-3">
            <Brand />
          </div>
          <nav aria-label="Main">
            {(me ? nav : nav.filter((n) => n.to === "/explore")).map((n) =>
              item(n),
            )}
          </nav>
          <LinkButton
            to={me ? "/write" : "/login"}
            variant="primary"
            size="large"
            className="mt-4 px-3 wide:mx-3"
          >
            <PenLine size={20} />
            <span className="hidden wide:inline">
              {me ? "Post a kuki" : "Sign in"}
            </span>
            <span className="sr-only wide:hidden">
              {me ? "Post a kuki" : "Sign in"}
            </span>
          </LinkButton>
        </header>
        <main
          id="main"
          aria-busy={navigation.state !== "idle"}
          className="min-w-0 py-5 pb-28 desktop:pb-10"
        >
          {children}
        </main>
        <aside
          className={cn(
            "hidden min-w-0 flex-col gap-5 py-5 full:sticky full:top-0 full:flex full:max-h-dvh full:overflow-auto",
            aside && "flex pb-28 desktop:col-start-2 full:col-start-3",
          )}
        >
          <div className={aside ? "hidden full:block" : ""}>
            <Form action="/search" role="search">
              <label htmlFor="rail-search" className="sr-only">
                Search
              </label>
              <Input
                id="rail-search"
                name="q"
                placeholder="Search tracks, topics, people"
                defaultValue={new URLSearchParams(search).get("q") || ""}
                className="border-0 bg-soft text-sm"
              />
            </Form>
          </div>
          {aside ||
            (me ? (
              <Stack>
                <Heading
                  level={2}
                  className="text-xs uppercase tracking-wider text-muted"
                >
                  Tracks you follow
                </Heading>
                {following.map((t) => (
                  <Link
                    key={t.id}
                    to={`/@${t.owner?.handle}/${t.slug}`}
                    className="flex items-center gap-3 rounded-xl p-2 hover:bg-soft"
                  >
                    <Avatar person={t.owner} size="small" />
                    <span>
                      <strong className="block text-sm">{t.title}</strong>
                      <span className="text-xs text-muted">
                        {t.owner?.name} · {t.status}
                      </span>
                    </span>
                  </Link>
                ))}
                <TextLink to="/following" className="text-sm">
                  Manage what you follow
                </TextLink>
              </Stack>
            ) : (
              <Stack>
                <Card>
                  <Stack>
                    <Heading level={2}>New to kukijar?</Heading>
                    <Text>
                      Follow the tracks you care about, not everything people
                      post.
                    </Text>
                    <LinkButton to="/login" variant="primary" size="large">
                      Sign in
                    </LinkButton>
                  </Stack>
                </Card>
                <Heading level={2} className="text-xs uppercase text-muted">
                  Topics
                </Heading>
                {topics.map((t) => (
                  <TextLink key={t.slug} to={"/t/" + t.slug}>
                    {t.name}
                  </TextLink>
                ))}
              </Stack>
            ))}
          <Row
            className={cn("text-sm text-muted", aside && "hidden full:flex")}
          >
            <TextLink to="/rules">House rules</TextLink>
            <span>·</span>
            <TextLink to="/privacy">Privacy</TextLink>
          </Row>
        </aside>
      </div>
      {me && (
        <>
          <nav
            aria-label="Mobile navigation"
            className="fixed inset-x-0 bottom-0 z-20 flex min-h-21 items-start border-t border-line bg-subtle px-2 pt-2 pb-[env(safe-area-inset-bottom)] desktop:hidden"
          >
            {nav.filter((n) => n.to !== "/saved").map((n) => item(n, true))}
          </nav>
          {roots.includes(pathname) && (
            <LinkButton
              to="/write"
              variant="primary"
              size="icon"
              className="fixed right-4 bottom-25 z-20 size-14 rounded-full desktop:hidden"
              aria-label="Post a kuki"
            >
              <PenLine />
            </LinkButton>
          )}
        </>
      )}
      <CookieNotice />
    </>
  );
}
function CookieNotice() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    setOpen(
      !document.cookie.split("; ").some((x) => x.startsWith("kk_notice=")),
    );
    document.cookie =
      "tz=" +
      encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone) +
      "; Path=/; Max-Age=31536000; SameSite=Lax" +
      (location.protocol === "https:" ? "; Secure" : "");
  }, []);
  if (!open) {
    return null;
  }
  return (
    <section
      role="region"
      aria-labelledby="cookie-heading"
      className="cookie-notice"
    >
      <h2 id="cookie-heading">We use cookies</h2>
      <p>
        We use essential cookies for basic site functions and for analytics. By
        using kukijar, you agree to this.
      </p>
      <Button
        variant="primary"
        className="cookie-notice-button"
        onClick={() => {
          document.cookie =
            "kk_notice=1; Path=/; Max-Age=31536000; SameSite=Lax" +
            (location.protocol === "https:" ? "; Secure" : "");
          setOpen(false);
        }}
      >
        OK, got it
      </Button>
      <TextLink to="/privacy" className="cookie-notice-privacy">
        Privacy policy
      </TextLink>
    </section>
  );
}
