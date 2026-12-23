// Keeps the /offline page and everything it loads, so the app still opens without a connection.
// Every other request goes to the network as usual.
const CACHE = "offline";
const FONTS = ["inter", "jetbrains-mono", "stix-two-text", "stix-two-text-italic"];

// Fetches /offline with the visitor's cookies, so the cached shell is theirs, and the assets
// of the current build. Runs again on each full load of the home page.
async function cacheOfflinePage() {
    const response = await fetch("/offline");

    if (!response.ok) {
        return;
    }

    const html = await response.clone().text();
    const assets = [...html.matchAll(/(?:href|src)="(\/assets\/[^"]+)"/g)].map((match) => match[1]);

    await caches.delete(CACHE);
    const cache = await caches.open(CACHE);

    await cache.put("/offline", response);

    await cache.addAll([
        ...new Set(assets),
        ...FONTS.map((font) => `/static/fonts/${font}.woff2`),
        "/static/img/favicon.svg",
    ]);
}

self.addEventListener("install", (event) => {
    event.waitUntil(cacheOfflinePage().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
    event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
    const { request } = event;
    const url = new URL(request.url);

    if (url.origin !== location.origin) {
        return;
    }

    // Signing out (a form post to /logout or /logout.data) forgets the signed-in shell.
    if (request.method === "POST" && url.pathname.startsWith("/logout")) {
        event.waitUntil(caches.delete(CACHE));
    }

    if (request.method !== "GET") {
        return;
    }

    if (request.mode === "navigate") {
        event.respondWith(
            fetch(request).then(
                (response) => {
                    if (url.pathname === "/") {
                        event.waitUntil(cacheOfflinePage().catch(() => {}));
                    }

                    return response;
                },
                async () =>
                    url.pathname === "/offline"
                        ? (await caches.match("/offline")) || Response.error()
                        : Response.redirect("/offline", 302),
            ),
        );

        return;
    }

    event.respondWith(
        fetch(request).catch(async () => (await caches.match(request)) || Response.error()),
    );
});
