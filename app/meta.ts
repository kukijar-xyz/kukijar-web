import type { MetaDescriptor } from "react-router";

type Preview = {
    noindex?: boolean;
    rss?: string;
    image?: string;
    thumbnail?: string;
    type?: "article" | "website";
};

export function metadata(title: string, description = "", url?: string, preview: Preview = {}) {
    const label = title.replace(/^kukijar · | · kukijar$/g, "");

    const tags: MetaDescriptor[] = [
        { title },
        { property: "og:title", content: label },
        { property: "og:type", content: preview.type || "website" },
        { property: "og:site_name", content: "kukijar" },
        { name: "twitter:title", content: label },
    ];

    if (description) {
        tags.push(
            { name: "description", content: description },
            { property: "og:description", content: description },
            { name: "twitter:description", content: description },
        );
    }

    if (url) {
        tags.push(
            { tagName: "link", rel: "canonical", href: url },
            { property: "og:url", content: url },
        );
    }

    if (!url || preview.noindex) {
        tags.push({ name: "robots", content: "noindex" });
    }

    if (preview.rss) {
        tags.push({
            tagName: "link",
            rel: "alternate",
            type: "application/rss+xml",
            title: label,
            href: preview.rss,
        });
    }

    if (preview.image) {
        tags.push(
            { property: "og:image", content: preview.image },
            { property: "og:image:width", content: "1200" },
            { property: "og:image:height", content: "630" },
            { property: "og:image:alt", content: "Share card: " + label },
            { name: "twitter:card", content: "summary_large_image" },
            { name: "twitter:image", content: preview.image },
        );
    } else {
        tags.push({ name: "twitter:card", content: "summary" });

        if (preview.thumbnail) {
            tags.push(
                { property: "og:image", content: preview.thumbnail },
                { property: "og:image:alt", content: label },
                { name: "twitter:image", content: preview.thumbnail },
            );
        }
    }

    return tags;
}
