export function metadata(
  title: string,
  description = "",
  url?: string,
  noindex = false,
  rss?: string,
) {
  const ogTitle = title.replace(/ · kukijar$/, "");

  return [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: ogTitle },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: "kukijar" },
    { name: "twitter:card", content: "summary_large_image" },
    ...(url
      ? [
          { tagName: "link", rel: "canonical", href: url },
          { property: "og:url", content: url },
        ]
      : []),
    ...(noindex ? [{ name: "robots", content: "noindex" }] : []),
    ...(rss
      ? [
          {
            tagName: "link",
            rel: "alternate",
            type: "application/rss+xml",
            title: "Track RSS",
            href: rss,
          },
        ]
      : []),
  ];
}
