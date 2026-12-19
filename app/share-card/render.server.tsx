import { readFileSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";
import satori, { type Font } from "satori";
import type { ThreadData } from "../api/types";
import { authorColor } from "../components/ui/colors";
import { DomUtils, parseDocument } from "htmlparser2";

function inter(style: string, weight: Font["weight"]): Font {
    return {
        name: "Inter",
        weight,
        data: readFileSync(`app/share-card/fonts/Inter-${style}.ttf`),
    };
}

const fonts = [inter("Regular", 400), inter("SemiBold", 600), inter("ExtraBold", 800)];

function excerpt(html = "") {
    const text = DomUtils.innerText(parseDocument(html).children).trim().replace(/\s+/g, " ");
    const characters = Array.from(text);

    if (characters.length > 220) {
        return characters.slice(0, 219).join("").trimEnd() + "…";
    }

    return text;
}

function content(title: string, text: string) {
    if (!title) {
        return <div style={{ fontSize: 60, lineHeight: 76 / 60, lineClamp: 4 }}>{text}</div>;
    }

    if (!text) {
        return <div style={{ fontSize: 84, lineHeight: 100 / 84, lineClamp: 3 }}>{title}</div>;
    }

    return (
        <>
            <div style={{ fontSize: 64, lineHeight: 78 / 64, lineClamp: 2 }}>{title}</div>
            <div
                style={{
                    fontSize: 44,
                    fontWeight: 400,
                    lineHeight: 60 / 44,
                    lineClamp: 2,
                    opacity: 224 / 255,
                }}
            >
                {text}
            </div>
        </>
    );
}

export async function renderShareCard(post: ThreadData) {
    const color = post.author?.color;
    let background = authorColor(color);

    if (color === "blue") {
        background = "#3b6fd4";
    }

    let label = post.track?.title || "";

    if (post.number) {
        label += " · #" + post.number;
    }

    return renderPng(
        <div
            style={{
                display: "flex",
                width: "100%",
                height: "100%",
                background,
                color: "white",
                fontFamily: "Inter",
                fontWeight: 600,
            }}
        >
            <div
                style={{
                    position: "absolute",
                    left: 72,
                    top: 72,
                    width: 1056,
                    fontSize: 32,
                    opacity: 220 / 255,
                    lineClamp: 1,
                }}
            >
                {label}
            </div>
            <div
                style={{
                    position: "absolute",
                    left: 72,
                    top: 140,
                    width: 1056,
                    height: 330,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "center",
                    gap: 20,
                    wordBreak: "break-word",
                }}
            >
                {content(post.title || "", excerpt(post.chunks?.[0]?.html))}
            </div>
            <div
                style={{
                    position: "absolute",
                    left: 72,
                    top: 492,
                    width: 1056,
                    height: 60,
                    display: "flex",
                    alignItems: "center",
                    fontSize: 34,
                }}
            >
                <div style={{ flexGrow: 1 }}>{"@" + post.author?.handle}</div>
                <svg width="46" height="46" viewBox="0 0 100 100" fill="white">
                    <rect x="24" y="4" width="52" height="14" rx="4" />
                    <rect x="12" y="22" width="76" height="74" rx="20" />
                    <circle cx="50" cy="60" r="25" fill={background} />
                    <circle cx="72" cy="40" r="11" />
                    <rect x="37" y="52" width="12" height="12" rx="3" />
                </svg>
                <div
                    style={{
                        marginLeft: 12,
                        fontSize: 44,
                        fontWeight: 800,
                        letterSpacing: -1.98,
                    }}
                >
                    kukijar
                </div>
            </div>
        </div>,
    );
}

export async function renderPng(card: React.ReactElement) {
    const svg = await satori(card, { width: 1200, height: 630, fonts });

    return new Resvg(svg).render().asPng();
}
