import { clsx } from "clsx";
import { Link } from "react-router";
import { JarMark } from "./jar-mark";

export function Brand({ className }: { className?: string }) {
    return (
        <Link
            to="/"
            className={clsx("brand flex items-center gap-2", className || "text-ink")}
            aria-label="kukijar home"
        >
            <JarMark />
            <span className="brand-wordmark text-2xl leading-none font-extrabold tracking-[-0.045em]">
                kukijar
            </span>
        </Link>
    );
}
