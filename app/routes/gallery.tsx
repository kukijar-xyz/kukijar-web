import type { Route } from "./+types/gallery";

export function loader() {
  if (process.env.NODE_ENV === "production") {
    throw new Response("Not found", { status: 404 });
  }

  return null;
}

export const meta: Route.MetaFunction = () => [
  { title: "Components · kukijar" },
  { name: "robots", content: "noindex" },
];

export default function Gallery() {
  return <main id="main">Component gallery</main>;
}
