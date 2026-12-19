import { reportServerError } from "../analytics.server";
import { mediaFile } from "../api/media.server";
import type { Schema } from "../api/types";
import { JarIcon } from "../components/jar-icon";
import { authorColor } from "../components/ui/colors";
import { initialsFor } from "../components/ui/initials";
import { renderPng } from "./render.server";

type Book = Schema<"ReadPage">;

export function chapterLabel(book: Book) {
    if (book.ended) {
        return "Finished. Read every chapter’s kukis";
    }

    if (book.current) {
        const chapter = book.chapter_list?.find((item) => item.n === book.current);
        let label = "Now on chapter " + book.current;

        if (chapter?.title) {
            label += ": " + chapter.title;
        }

        return label;
    }

    if (!book.starts_on) {
        return "Starting soon";
    }

    const date = new Date(book.starts_on).toLocaleDateString("en", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
    });

    let pace = "week";

    if (book.pace_days === 14) {
        pace = "2 weeks";
    }

    return `Starts ${date}, a chapter every ${pace}`;
}

async function loadCover(source: Book["cover_url"]) {
    if (!source) {
        return;
    }

    // The API returns stored covers as APP_URL/media/{path}.
    const prefix = process.env.APP_URL + "/media/";

    if (!source.startsWith(prefix)) {
        return;
    }

    try {
        const response = await mediaFile(source.slice(prefix.length));
        const type = response.headers.get("content-type")?.split(";")[0];

        if (
            !response.ok ||
            !type ||
            !["image/jpeg", "image/png", "image/gif", "image/webp"].includes(type)
        ) {
            return;
        }

        const bytes = await response.arrayBuffer();

        return "data:" + type + ";base64," + Buffer.from(bytes).toString("base64");
    } catch (error) {
        reportServerError(error);

        return;
    }
}

function illustratedCover(title: string) {
    let size = 37;

    if (title.length > 30) {
        size = 34;
    }

    return (
        <div
            style={{
                position: "relative",
                display: "flex",
                width: 304,
                height: 424,
                alignItems: "flex-end",
            }}
        >
            <svg
                width="324"
                height="424"
                viewBox="0 0 324 424"
                style={{ position: "absolute", top: 0, left: 0 }}
            >
                <defs>
                    <mask id="book">
                        <rect width="304" height="424" rx="20" fill="white" />
                        <circle cx="296" cy="26" r="50" fill="black" />
                        <circle cx="308" cy="92" r="32" fill="black" />
                        <circle cx="230" cy="-6" r="30" fill="black" />
                    </mask>
                </defs>
                <g mask="url(#book)">
                    <rect width="304" height="424" fill="#f6f4ef" />
                    <rect width="22" height="424" fill="#d6d0c4" />
                </g>
                <rect x="264" y="20" width="18" height="18" rx="4" fill="#f6f4ef" />
                <rect x="291" y="50" width="13" height="13" rx="3" fill="#f6f4ef" />
                <rect x="294" y="2" width="10" height="10" rx="2.5" fill="#f6f4ef" />
            </svg>
            <div
                style={{
                    position: "absolute",
                    left: 46,
                    bottom: 30,
                    width: 238,
                    fontSize: size,
                    fontWeight: 800,
                    lineHeight: 1.14,
                    letterSpacing: -0.035 * size,
                    color: "#16161a",
                    lineClamp: 7,
                    wordBreak: "break-word",
                }}
            >
                {title}
            </div>
        </div>
    );
}

function progress(book: Book) {
    const count = Math.min(book.chapters ?? book.chapter_list?.length ?? 0, 100);

    if (count < 1) {
        return null;
    }

    const gap = Math.min(9, Math.floor(180 / count));
    const size = Math.min(30, Math.floor(712 / count) - gap);

    return (
        <div style={{ display: "flex", gap, marginBottom: 16 }}>
            {Array.from({ length: count }, (_, index) => {
                const active = !book.ended && index + 1 === book.current;
                let background = "transparent";

                if (book.ended || index < (book.current ?? 0)) {
                    background = "white";
                }

                return (
                    <div
                        key={index}
                        style={{
                            position: "relative",
                            boxSizing: "border-box",
                            display: "flex",
                            width: size,
                            height: size,
                            borderRadius: Math.round(size / 5),
                            border: "2px solid rgba(255,255,255,0.7)",
                            background,
                        }}
                    >
                        {active && (
                            <div
                                style={{
                                    boxSizing: "border-box",
                                    position: "absolute",
                                    left: -8,
                                    top: -8,
                                    width: size + 12,
                                    height: size + 12,
                                    borderRadius: Math.round(size / 5) + 6,
                                    border: "3px solid white",
                                }}
                            />
                        )}
                    </div>
                );
            })}
        </div>
    );
}

export async function renderBookCard(book: Book) {
    const title = book.title || "";
    const host = book.host?.name || book.host?.handle;
    let background = authorColor(book.host?.color);

    if (background === "#e0662d") {
        background = "#b94e1a";
    }

    const cover = await loadCover(book.cover_url);
    let coverArt = illustratedCover(title);

    if (cover) {
        coverArt = (
            <img
                src={cover}
                width={304}
                height={399}
                style={{ objectFit: "cover", borderRadius: 6 }}
            />
        );
    }

    const size = Math.max(44, Math.min(92, Math.round(2800 / title.length)));

    return renderPng(
        <div
            style={{
                display: "flex",
                boxSizing: "border-box",
                width: 1200,
                height: 630,
                background,
                color: "white",
                fontFamily: "Inter",
                fontWeight: 600,
                fontSize: 26,
                padding: "56px 64px 48px",
                flexDirection: "column",
                justifyContent: "space-between",
            }}
        >
            <div
                style={{
                    display: "flex",
                    height: 424,
                    justifyContent: "space-between",
                    alignItems: "center",
                }}
            >
                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        width: 712,
                        height: 424,
                    }}
                >
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 12,
                            height: 32,
                        }}
                    >
                        <svg
                            width="30"
                            height="30"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="white"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M12 6.5C10 5 7 4.5 3 4.5v14c4 0 7 .5 9 2 2-1.5 5-2 9-2v-14c-4 0-7 .5-9 2zM12 6.5v14" />
                        </svg>
                        Book club
                    </div>
                    <div
                        style={{
                            marginTop: 18,
                            fontSize: size,
                            lineHeight: 1.04,
                            letterSpacing: -0.035 * size,
                            fontWeight: 800,
                            lineClamp: Math.floor(229 / (size * 1.04)),
                            wordBreak: "break-word",
                        }}
                    >
                        {title}
                    </div>
                    <div
                        style={{
                            marginTop: 18,
                            fontSize: 24,
                            fontWeight: 500,
                            lineHeight: 32 / 24,
                            opacity: 0.92,
                            lineClamp: 1,
                        }}
                    >
                        {book.authors}
                    </div>
                    <div style={{ flexGrow: 1 }} />
                    {progress(book)}
                    <div
                        style={{
                            fontSize: 28,
                            fontWeight: 700,
                            lineHeight: 34 / 28,
                            letterSpacing: -0.28,
                            lineClamp: 1,
                        }}
                    >
                        {chapterLabel(book)}
                    </div>
                </div>
                {coverArt}
            </div>
            <div style={{ display: "flex", alignItems: "center", height: 68 }}>
                {host && (
                    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                        <div
                            style={{
                                display: "flex",
                                width: 60,
                                height: 60,
                                borderRadius: 30,
                                background: "white",
                                color: background,
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: 23,
                                fontWeight: 700,
                            }}
                        >
                            {initialsFor(host)}
                        </div>
                        <div style={{ width: 660, lineClamp: 1 }}>{"Hosted by " + host}</div>
                    </div>
                )}
                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "flex-end",
                        marginLeft: "auto",
                        gap: 4,
                    }}
                >
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 9,
                            fontSize: 34,
                            fontWeight: 800,
                            lineHeight: 38 / 34,
                            letterSpacing: -1.53,
                        }}
                    >
                        <JarIcon size={34} mask="jar" />
                        kukijar
                    </div>
                    <div style={{ fontSize: 20, fontWeight: 500, lineHeight: 1.3 }}>
                        Learn it. Build it. Put it in the jar.
                    </div>
                </div>
            </div>
        </div>,
    );
}
