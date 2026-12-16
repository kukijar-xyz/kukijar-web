import { clsx } from "clsx";
import { useAppContext } from "../context";
import { WritingTips } from "./writing-tips";
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Bookmark,
  Home,
  PenLine,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useEffect, useId, useState, type ReactNode } from "react";
import { Link, useLocation, useMatch, useNavigation } from "react-router";
import type { Me, Schema } from "../api/types";
import { Form } from "./form";
import {
  Avatar,
  Button,
  Card,
  Heading,
  LinkButton,
  Row,
  Stack,
  Text,
  TextLink,
  cn,
} from "./ui";

export function JarMark({ size = 32 }: { size?: number }) {
  const mask = useId();

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <mask id={mask}>
          <rect width="100" height="100" fill="black" />
          <rect x="24" y="4" width="52" height="13" rx="4" fill="white" />
          <rect x="31" y="15" width="38" height="10" fill="white" />
          <rect x="12" y="22" width="76" height="74" rx="20" fill="white" />
          <circle cx="50" cy="60" r="25" fill="black" />
          <circle cx="71" cy="41" r="9" fill="white" />
          <circle cx="76" cy="52" r="6" fill="white" />
          <rect x="36" y="52" width="11" height="11" rx="2" fill="white" />
          <rect x="53" y="64" width="10" height="10" rx="2" fill="white" />
        </mask>
      </defs>
      <rect
        width="100"
        height="100"
        fill="currentColor"
        mask={`url(#${mask})`}
      />
    </svg>
  );
}

export function Brand({ className }: { className?: string }) {
  return (
    <Link
      to="/"
      className={clsx("flex items-center gap-2", className || "text-ink")}
      aria-label="kukijar home"
    >
      <JarMark />
      <span className="brand-wordmark text-2xl leading-none font-extrabold tracking-[-0.045em]">
        kukijar
      </span>
    </Link>
  );
}

export function Navigation({ mobile = false }: { mobile?: boolean }) {
  const { viewer: me } = useAppContext();
  const { pathname } = useLocation();
  const editing = useMatch("/p/:id/edit");
  const profile = useMatch("/:handle");
  const track = useMatch("/:handle/:track/*");
  const visiting = (profile || track)?.params.handle;
  const otherMember =
    visiting?.startsWith("@") && visiting !== "@" + me?.handle;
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
    (to === "/" &&
      ((pathname.startsWith("/p/") && !editing) ||
        (otherMember && track !== null))) ||
    (to === "/reads" && pathname.startsWith("/reads/")) ||
    (to === "/explore" &&
      (pathname.startsWith("/t/") || (otherMember && profile !== null))) ||
    (to === "/@" + me?.handle &&
      (pathname.startsWith(to + "/") ||
        pathname.startsWith("/tracks/") ||
        ["/drafts", "/saved", "/settings/profile", "/invites"].includes(
          pathname,
        )));
  const item = (n: (typeof nav)[number]) => {
    function renderNavLabel() {
      if (!n.icon) {
        return undefined;
      }

      if (
        n.label === "Notifications" &&
        me?.unread &&
        pathname !== "/notifications"
      ) {
        return "Notifications, new since your last visit";
      }

      if (n.label === "Reads") {
        return "Reads (book clubs)";
      }

      return n.label;
    }

    function renderNavIcon() {
      if (n.icon) {
        return (
          <n.icon
            size={26}
            strokeWidth={active(n.to) && n.label === "Explore" ? 2.8 : 1.9}
            fill={
              active(n.to) && n.label !== "Explore" ? "currentColor" : "none"
            }
            aria-hidden="true"
          />
        );
      }

      return (
        <span aria-hidden="true" className="nav-avatar">
          <Avatar person={me!} size="small" tint />
        </span>
      );
    }

    return (
      <Link
        key={n.to}
        to={n.to}
        prefetch={n.to === "/notifications" ? "none" : "intent"}
        viewTransition
        aria-label={renderNavLabel()}
        aria-current={active(n.to) ? "page" : undefined}
        className={cn(
          "relative flex h-12.5 items-center gap-3.5 rounded-xl px-3 text-section leading-ui text-content hover:bg-soft",
          active(n.to) ? "font-bold" : "font-medium",
          mobile && "mobile-tab flex-1 justify-center px-1 text-muted",
        )}
      >
        {renderNavIcon()}
        {n.label === "Notifications" &&
          me?.unread &&
          pathname !== "/notifications" && (
            <span
              className="unread-dot absolute top-3 left-7.75 size-2.25 rounded-full bg-ink ring-2 ring-page"
              aria-hidden="true"
            />
          )}
        <span className={cn("sr-only", !mobile && "wide:not-sr-only")}>
          {n.label}
        </span>
      </Link>
    );
  };
  if (mobile && me) {
    return (
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-20 flex min-h-21 items-start border-t border-line bg-subtle px-2 pt-2 pb-[env(safe-area-inset-bottom)] desktop:hidden"
      >
        {[nav[0], nav[1], nav[3], nav[2], nav[5]].map(item)}
      </nav>
    );
  }

  return (
    <nav className="flex flex-col gap-0.5" aria-label="Main">
      {(me ? nav : nav.filter((n) => n.to === "/explore")).map(item)}
    </nav>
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
  const { pathname } = useLocation();
  const navigation = useNavigation();
  const editing = useMatch("/p/:id/edit");
  const planning = useMatch("/tracks/:id/roadmap/edit");
  const writing = pathname === "/write" || !!editing;
  const policy = pathname === "/privacy" || pathname === "/rules";
  const roots = [
    "/",
    "/explore",
    "/notifications",
    "/reads",
    "/@" + me?.handle,
  ];

  function renderMobileBrand() {
    if (policy || roots.includes(pathname)) {
      return <Brand />;
    }

    return (
      <TextLink to="/">
        <ArrowLeft aria-label="Back to feed" />
      </TextLink>
    );
  }

  function renderMobileActions() {
    if (me && policy) {
      return (
        <>
          <LinkButton to="/search" variant="ghost" aria-label="Search">
            <Search size={20} />
          </LinkButton>
          <LinkButton to="/">Done</LinkButton>
        </>
      );
    }

    if (!me) {
      return (
        <>
          <LinkButton to="/explore" variant="ghost" aria-label="Explore">
            <Search size={20} />
          </LinkButton>
          <LinkButton to="/login" variant="primary">
            Sign in
          </LinkButton>
        </>
      );
    }

    return (
      <LinkButton
        to="/following"
        variant="ghost"
        aria-label="Manage what you follow"
      >
        <SlidersHorizontal size={20} />
      </LinkButton>
    );
  }

  function renderRailContent() {
    if (planning) {
      return (
        <Card className="px-4.5 py-4">
          <h2 className="text-sm leading-ui font-bold">How roadmaps work</h2>
          <ul className="mt-2.5 grid list-disc gap-1.5 pl-4.5 text-caption leading-normal text-secondary">
            <li>
              Made a plan with AI or in a doc? Paste each part into its step, as
              it is.
            </li>
            <li>Check a step on the Roadmap tab when it’s done.</li>
            <li>Pick a step when you post a kuki. It shows under that step.</li>
            <li>
              A step checked without a kuki shows faint. Show the real work.
            </li>
            <li>
              Drag a step by its handle to reorder. With a keyboard, press
              Space, use the arrow keys, then press Space again.
            </li>
            <li>Deleting a step never deletes its kukis.</li>
          </ul>
        </Card>
      );
    }

    if (writing) {
      return <WritingTips />;
    }

    function renderTrackList() {
      if (me) {
        return (
          <Stack className="gap-0.5">
            <Heading level={2} className="rail-label">
              Tracks you follow
            </Heading>
            {following.map((t) => (
              <Link
                key={t.id}
                prefetch="intent"
                to={`/@${t.owner?.handle}/${t.slug}`}
                className="flex items-center gap-3 rounded-xl px-2.5 py-2 leading-ui hover:bg-soft"
              >
                <Avatar person={t.owner} size="tile" tint />
                <span>
                  <strong className="block text-label font-semibold">
                    {t.title}
                  </strong>
                  <span className="block text-caption text-muted">
                    {t.owner?.name} · {t.status}
                  </span>
                </span>
              </Link>
            ))}
            <TextLink
              to="/following"
              className="flex items-center gap-3 rounded-xl px-2.5 py-2 text-label leading-ui font-medium text-secondary no-underline hover:bg-soft"
            >
              <span className="flex size-7.5 flex-none items-center justify-center rounded-lg bg-soft text-body">
                <SlidersHorizontal size={16} />
              </span>
              Manage what you follow
            </TextLink>
          </Stack>
        );
      }

      return (
        <Stack className="gap-5">
          <Card className="flex flex-col gap-2.5 p-4">
            <h2 className="text-subtitle leading-ui font-bold tracking-book">
              New to kukijar?
            </h2>
            <Text className="text-sm leading-normal">
              Reading is free. Sign in to follow just the tracks you want, react
              and post. New members start on probation, so the feed stays real.
            </Text>
            <LinkButton
              className="h-11 rounded-full text-label leading-5"
              to="/login"
              variant="primary"
            >
              Sign in
            </LinkButton>
          </Card>
          <nav aria-labelledby="rail-topics" className="flex flex-col gap-0.5">
            <Heading level={2} id="rail-topics" className="rail-label">
              Topics
            </Heading>
            {topics.map((topic) => (
              <TextLink
                key={topic.slug}
                to={"/t/" + topic.slug}
                className="flex items-center justify-between gap-3 rounded-xl p-2.5 leading-ui no-underline hover:bg-soft"
              >
                <strong className="text-label font-semibold">
                  {topic.name}
                </strong>
                <span className="text-caption text-muted">
                  {topic.learners} learning
                </span>
              </TextLink>
            ))}
          </nav>
        </Stack>
      );
    }

    return aside || renderTrackList();
  }

  return (
    <>
      <div
        role="banner"
        className="mobile-header border-b border-line bg-subtle px-3.5 py-2.5 desktop:hidden"
      >
        <Row className="justify-between">
          {renderMobileBrand()}
          <Row>{renderMobileActions()}</Row>
        </Row>
      </div>
      <div className="app-shell mx-auto grid max-w-shell grid-cols-1 items-start gap-7 px-3 desktop:px-4 desktop:grid-cols-[64px_minmax(0,600px)] desktop:justify-center wide:grid-cols-[220px_minmax(0,600px)] full:grid-cols-[minmax(160px,240px)_minmax(0,600px)_minmax(220px,300px)]">
        <header className="sticky top-0 hidden max-h-dvh flex-col gap-0.5 overflow-auto pt-5 pb-8 desktop:flex">
          <div className="sidebar-brand overflow-hidden px-3 pb-4.5">
            <Brand />
          </div>
          <Navigation />
          <LinkButton
            to={me ? "/write" : "/login"}
            variant="primary"
            size="large"
            className="mt-4.5 h-12.5 self-start text-subtitle leading-ui desktop:max-wide:w-12.5 desktop:max-wide:has-[svg]:px-0 wide:mx-3 not-has-[svg]:px-7"
          >
            {me && <PenLine size={20} />}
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
          className="min-w-0 pt-3 pb-28 desktop:pt-5 desktop:pb-10"
        >
          {children}
          {me &&
            !writing &&
            !planning &&
            (roots.includes(pathname) ||
              ["/drafts", "/saved"].includes(pathname)) && (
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
        </main>
        <aside
          aria-label="Sidebar"
          className={cn(
            "hidden min-w-0 flex-col gap-5 py-5 full:sticky full:top-0 full:flex full:max-h-dvh full:overflow-auto",
            aside && "flex pb-28 desktop:col-start-2 full:col-start-3",
          )}
        >
          <div className={aside ? "hidden full:block" : ""}>
            <RailSearch />
          </div>
          {renderRailContent()}
          <Row className={cn("rail-links", aside && "hidden full:flex")}>
            <TextLink to="/rules">House rules</TextLink>
            <span>·</span>
            <TextLink to="/privacy">Privacy</TextLink>
          </Row>
        </aside>
      </div>
      {me && !writing && !planning && <Navigation mobile />}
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
      className={clsx(
        "cookie-notice fixed inset-x-3 bottom-3 z-30 flex flex-col gap-3 rounded-[18px] border border-line",
        "bg-card p-5 text-content shadow-[0_12px_32px_rgb(22_22_26/14%)]",
        "desktop:right-auto desktop:bottom-6 desktop:left-6 desktop:w-100 desktop:gap-3.5 desktop:p-5.5",
        "desktop:shadow-[0_12px_32px_rgb(22_22_26/12%)] dark:shadow-[0_12px_32px_rgb(0_0_0/50%)]",
      )}
    >
      <h2 id="cookie-heading" className="text-[17px] leading-ui font-bold">
        We use cookies
      </h2>
      <p className="text-sm leading-[1.55] text-body">
        We use essential cookies for basic site functions and for analytics. By
        using kukijar, you agree to this.
      </p>
      <Button
        variant="primary"
        className="h-12 min-h-12 w-full rounded-xl border border-ink text-label leading-ui desktop:h-11 desktop:min-h-11 desktop:text-sm desktop:leading-ui"
        onClick={() => {
          document.cookie =
            "kk_notice=1; Path=/; Max-Age=31536000; SameSite=Lax" +
            (location.protocol === "https:" ? "; Secure" : "");
          setOpen(false);
        }}
      >
        OK, got it
      </Button>
      <TextLink
        to="/privacy"
        className="self-center py-1 text-caption leading-ui text-secondary underline-offset-2 desktop:self-stretch desktop:py-0"
      >
        Privacy policy
      </TextLink>
    </section>
  );
}

export function RailSearch() {
  const id = useId();
  const { search, pathname } = useLocation();
  const query = new URLSearchParams(search).get("q") || "";

  return (
    <Form
      pending="Searching…"
      action="/search"
      role="search"
      className="rail-search has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-muted flex h-11.5 items-center gap-2.5 rounded-xl bg-soft px-3.5 text-secondary"
    >
      <Search className="flex-none" size={18} aria-hidden="true" />
      <label htmlFor={id} className="sr-only">
        Search
      </label>
      <input
        className="min-w-0 flex-1 border-0 bg-transparent text-label leading-ui font-normal text-content outline-none"
        id={id}
        type="search"
        name="q"
        placeholder="Search tracks, topics, people"
        key={query}
        defaultValue={query}
      />
      {pathname === "/search" && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={(event) => {
            const input = event.currentTarget.form?.querySelector("input");
            if (input) {
              input.value = "";
              input.focus();
            }
          }}
        >
          <X size={15} />
        </button>
      )}
    </Form>
  );
}
