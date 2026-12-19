import type { LoaderFunctionArgs } from "react-router";
import { appOrigin } from "../api/http.server";

export function loader({ request }: LoaderFunctionArgs) {
    const origin = appOrigin(request);

    const urls = ["/", "/explore", "/rules", "/privacy"]
        .map((path) => `  <url><loc>${origin}${path}</loc></url>`)
        .join("\n");

    return new Response(
        `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`,
        { headers: { "Content-Type": "application/xml; charset=utf-8" } },
    );
}
