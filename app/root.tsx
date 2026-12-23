import { captureException, initAnalytics } from "./analytics";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toast } from "radix-ui";
import { LazyMotion, domAnimation, MotionConfig } from "motion/react";
import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import {
    Links,
    Meta,
    Outlet,
    Scripts,
    ScrollRestoration,
    isRouteErrorResponse,
    useMatches,
    useRouteError,
} from "react-router";
import { AppProvider, useAppContext } from "./context";
import type { Me } from "./api/types";
import "./styles/app.css";

const themeScript = `(()=>{const h=document.documentElement,m=matchMedia("(prefers-color-scheme: dark)");if(h.dataset.pick==="system")h.dataset.theme=m.matches?"dark":"light"})()`;
// Production only: a service worker would serve stale modules to the dev server.
const serviceWorkerScript = `navigator.serviceWorker?.register("/sw.js")`;

export function Layout({ children }: { children: ReactNode }) {
    const matches = useMatches();

    const me = (
        matches.find((match) => match.id === "routes/app/index")?.loaderData as
            { me?: Me } | undefined
    )?.me;

    useLayoutEffect(() => {
        initAnalytics(me?.id);
    }, [me?.id]);

    return (
        <AppProvider viewer={me || null}>
            <Document>{children}</Document>
        </AppProvider>
    );
}

function Document({ children }: { children: ReactNode }) {
    const { theme: pick } = useAppContext();

    return (
        <html
            lang="en"
            data-pick={pick}
            data-theme={pick === "system" ? undefined : pick}
            suppressHydrationWarning
        >
            <head>
                <meta charSet="utf-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <script dangerouslySetInnerHTML={{ __html: themeScript }} />
                <meta name="msvalidate.01" content="07D581470670AB053CA0FD7C8D1763C1" />
                <Meta />
                <Links />
                <link rel="icon" href="/static/img/favicon.svg" type="image/svg+xml" />
                <link rel="manifest" href="/manifest.webmanifest" />
                <link rel="apple-touch-icon" href="/static/img/apple-touch-icon.png" />
                <meta name="theme-color" content="#f6f4ef" media="(prefers-color-scheme: light)" />
                <meta name="theme-color" content="#121214" media="(prefers-color-scheme: dark)" />
                {import.meta.env.PROD && (
                    <script dangerouslySetInnerHTML={{ __html: serviceWorkerScript }} />
                )}
            </head>
            <body className="bg-page font-sans leading-[1.6] text-content">
                <a href="#main" className="fixed -top-25 left-2 z-100 bg-card p-3 focus:top-2">
                    Skip to content
                </a>
                {children}
                <ScrollRestoration />
                <Scripts />
            </body>
        </html>
    );
}

export default function App() {
    const [queryClient] = useState(() => new QueryClient());

    return (
        <QueryClientProvider client={queryClient}>
            <MotionConfig
                reducedMotion="user"
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
                <LazyMotion features={domAnimation} strict>
                    <Toast.Provider duration={6000} label="Error">
                        <Outlet />
                        <Toast.Viewport
                            className="error-viewport pointer-events-none fixed bottom-[calc(88px+env(safe-area-inset-bottom))] left-1/2 z-1000 grid w-[calc(100%-24px)] -translate-x-1/2 gap-2.5 desktop:bottom-[calc(24px+env(safe-area-inset-bottom))] desktop:max-w-100"
                            label="Errors ({hotkey})"
                        />
                    </Toast.Provider>
                </LazyMotion>
            </MotionConfig>
        </QueryClientProvider>
    );
}

export function ErrorBoundary() {
    const error = useRouteError();
    const missing = isRouteErrorResponse(error) && error.status === 404;
    let title = "Something went wrong on our side.";
    let body = "Please try again in a moment.";

    if (missing) {
        title = "We couldn’t find that page.";
        body = "It may have been moved or deleted.";
    } else if (typeof navigator !== "undefined" && !navigator.onLine) {
        title = "You’re offline.";
        body = "Connect to the internet and try again.";
    }

    useEffect(() => {
        captureException(
            isRouteErrorResponse(error) ? new Error(`${error.status} ${error.statusText}`) : error,
        );
    }, [error]);

    return (
        <main id="main" className="mx-auto max-w-center p-8">
            <h1 className="text-2xl font-bold">{title}</h1>
            <p className="my-4">{body}</p>
            <a href="/explore" className="underline">
                Explore kukijar
            </a>
        </main>
    );
}
