import { PenLine } from "lucide-react";
import type { ReactNode } from "react";
import { useLocation, useMatch, useNavigation } from "react-router";
import type { Me, Schema } from "@api/types";
import { LinkButton, Row, TextLink, cn } from "@components/ui";
import { Brand } from "./brand";
import { CookieNotice } from "./cookie-notice";
import { MobileActions } from "./mobile-actions";
import { MobileBrand } from "./mobile-brand";
import { Navigation } from "./navigation";
import { RailContent } from "./rail-content";
import { RailSearch } from "./rail-search";

type Props = {
    me: Me | null;
    following?: Schema<"FollowedTrack">[];
    topics?: Schema<"Topic">[];
    aside?: ReactNode;
    children: ReactNode;
};

export function Shell({ me, following = [], topics = [], aside, children }: Props) {
    const { pathname } = useLocation();
    const navigation = useNavigation();
    const editing = useMatch("/p/:id/edit");
    const planning = useMatch("/tracks/:id/roadmap/edit");
    const writing = pathname === "/write" || !!editing;
    const policy = pathname === "/privacy" || pathname === "/rules";
    const roots = ["/", "/explore", "/notifications", "/reads", "/@" + me?.handle];

    return (
        <>
            <div
                role="banner"
                className="mobile-header border-b border-line bg-subtle px-3.5 py-2.5 desktop:hidden"
            >
                <Row className="justify-between">
                    <MobileBrand home={policy || roots.includes(pathname)} />
                    <Row>
                        <MobileActions signedIn={!!me} policy={policy} />
                    </Row>
                </Row>
            </div>
            <div className="app-shell mx-auto grid max-w-shell grid-cols-1 items-start gap-7 px-3 desktop:px-4 desktop:grid-cols-[64px_minmax(0,600px)] desktop:justify-center wide:grid-cols-[220px_minmax(0,600px)] full:grid-cols-[minmax(160px,240px)_minmax(0,600px)_minmax(220px,300px)]">
                <header className="sticky top-0 hidden max-h-dvh flex-col gap-0.5 overflow-auto pt-5 pb-8 desktop:flex">
                    <div className="sidebar-brand px-3 pb-4.5">
                        <Brand />
                    </div>
                    <Navigation />
                    <LinkButton
                        to={me ? "/write" : "/login"}
                        prefetch="intent"
                        variant="primary"
                        size="large"
                        className="mt-4.5 h-12.5 self-start text-subtitle leading-ui desktop:max-wide:w-12.5 desktop:max-wide:has-[svg]:px-0 wide:mx-3 not-has-[svg]:px-7"
                    >
                        {me && <PenLine size={20} />}
                        <span className="hidden wide:inline">{me ? "Post a kuki" : "Sign in"}</span>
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
                        (roots.includes(pathname) || ["/drafts", "/saved"].includes(pathname)) && (
                            <LinkButton
                                to="/write"
                                prefetch="intent"
                                variant="primary"
                                size="icon"
                                className="fixed right-4 bottom-[calc(--spacing(20)+env(safe-area-inset-bottom))] z-20 size-14 rounded-full desktop:hidden"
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
                    <RailContent
                        planning={!!planning}
                        writing={writing}
                        aside={aside}
                        signedIn={!!me}
                        following={following}
                        topics={topics}
                    />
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
