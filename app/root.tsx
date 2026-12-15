import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  isRouteErrorResponse,
  useRouteError,
} from "react-router";
import type { ReactNode } from "react";
import "./styles/app.css";

const themeScript = `(()=>{const h=document.documentElement,m=matchMedia("(prefers-color-scheme: dark)");const apply=()=>{if(h.dataset.pick==="system")h.dataset.theme=m.matches?"dark":"light"};apply();m.addEventListener("change",apply)})()`;

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-pick="system" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <Meta />
        <Links />
        <link rel="icon" href="/static/img/favicon.svg" type="image/svg+xml" />
      </head>
      <body>
        <a href="#main" className="skip">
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
  return <Outlet />;
}
export function ErrorBoundary() {
  const error = useRouteError();
  const missing = isRouteErrorResponse(error) && error.status === 404;
  return (
    <main id="main" className="mx-auto max-w-center p-8">
      <h1 className="text-2xl font-bold">
        {missing ? "Nothing here." : "Something went wrong."}
      </h1>
      <p className="my-4">
        {missing
          ? "That page may have moved, or never existed."
          : "Please try again in a moment."}
      </p>
      <a href="/explore" className="underline">
        Explore kukijar
      </a>
    </main>
  );
}
