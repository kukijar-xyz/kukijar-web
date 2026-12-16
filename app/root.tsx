import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toast } from "radix-ui";
import { LazyMotion, domAnimation, MotionConfig } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  isRouteErrorResponse,
  useLoaderData,
  useMatches,
  useRouteError,
} from "react-router";
import { AppProvider, useAppContext } from "./context";
import type { Me } from "./api/types";
import "./styles/app.css";

const themeScript = `(()=>{const h=document.documentElement,m=matchMedia("(prefers-color-scheme: dark)");if(h.dataset.pick==="system")h.dataset.theme=m.matches?"dark":"light"})()`;

export function Layout({ children }: { children: ReactNode }) {
  const matches = useMatches();
  const me = (
    matches.find((m) => m.id === "routes/app")?.loaderData as
      { me?: Me } | undefined
  )?.me;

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
        <Meta />
        <Links />
        <link rel="icon" href="/static/img/favicon.svg" type="image/svg+xml" />
      </head>
      <body className="bg-page font-sans leading-[1.6] text-content">
        <a
          href="#main"
          className="fixed -top-25 left-2 z-100 bg-card p-3 focus:top-2"
        >
          Skip to content
        </a>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export function loader() {
  const key = process.env.POSTHOG_KEY?.trim();
  if (
    !key ||
    process.env.NODE_ENV !== "production" ||
    process.env.KUKIJAR_MOCK === "1"
  ) {
    return null;
  }

  return { key, host: process.env.POSTHOG_HOST || "https://eu.i.posthog.com" };
}

export const shouldRevalidate = () => false;

export default function App() {
  const analytics = useLoaderData<typeof loader>();
  useEffect(() => {
    if (!analytics) {
      return;
    }

    function start() {
      void import("./analytics.client")
        .then(({ startAnalytics }) => startAnalytics(analytics!))
        .catch(() => {
          // Analytics can be blocked without affecting the app.
        });
    }

    if ("prerendering" in document && document.prerendering) {
      document.addEventListener("prerenderingchange", start, { once: true });

      return () => document.removeEventListener("prerenderingchange", start);
    }

    start();
  }, [analytics]);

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

  return (
    <main id="main" className="mx-auto max-w-center p-8">
      <h1 className="text-2xl font-bold">
        {missing
          ? "We couldn’t find that page."
          : "Something went wrong on our side."}
      </h1>
      <p className="my-4">
        {missing
          ? "It may have been moved or deleted."
          : "Please try again in a moment."}
      </p>
      <a href="/explore" className="underline">
        Explore kukijar
      </a>
    </main>
  );
}
