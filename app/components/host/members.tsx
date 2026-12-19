import { Users } from "lucide-react";
import { useState } from "react";
import type { Schema } from "@api/types";
import { EmptyState } from "@components/ui";
import { MemberRow } from "./member-row";

export function Members({ read }: { read: Schema<"ReadPage"> }) {
    const [showAll, setShowAll] = useState(false);
    const people = read.people ?? [];
    let visible = people;

    if (!showAll) {
        visible = people.slice(0, 6);
    }

    const left = (read.cap ?? 0) - (read.members ?? 0);

    return (
        <div className="host-list">
            <p>
                {read.members} {read.members === 1 ? "member" : "members"}, you included · {left}{" "}
                {left === 1 ? "place" : "places"} left
            </p>
            {!people.length && <EmptyState icon={Users} title="No members to show." />}
            <section className="min-w-0 rounded-card bg-card empty:hidden max-desktop:border max-desktop:border-line max-desktop:px-3.5">
                {visible.map((person) => (
                    <MemberRow key={person.user_id} read={read} person={person} />
                ))}
                {visible.length < people.length && (
                    <button
                        className="w-full border-t border-line-soft py-3.75 text-left font-semibold text-content"
                        type="button"
                        onClick={() => setShowAll(true)}
                    >
                        Show all members
                    </button>
                )}
            </section>
            <p className="member-note text-caption text-secondary">
                Removing someone gives them back their track with its own roadmap. Their kukis stay
                on it and leave the chapter pages. They get a notification.
                <span className="hidden desktop:inline"> You can't leave a read you host.</span>
            </p>
        </div>
    );
}
