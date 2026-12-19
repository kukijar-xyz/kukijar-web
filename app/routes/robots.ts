import type { LoaderFunctionArgs } from "react-router";
import { appOrigin } from "../api/http.server";

export function loader({ request }: LoaderFunctionArgs) {
    return new Response(`User-agent: *
Disallow: /api/
Disallow: /auth/
Disallow: /internal/
Disallow: /login
Disallow: /onboarding
Disallow: /settings/
Disallow: /notifications
Disallow: /invites
Disallow: /saved
Disallow: /following
Disallow: /search
Disallow: /write
Disallow: /tracks/
Disallow: /slop-reasons
Disallow: /*/edit

Sitemap: ${appOrigin(request)}/sitemap.xml
`);
}
