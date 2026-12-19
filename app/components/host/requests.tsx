import { CircleAlert, UserPlus } from "lucide-react";
import type { Schema } from "@api/types";
import { date } from "@app/dates";
import { EmptyState } from "@components/ui";
import { RequestCard } from "./request-card";

export function Requests({ read }: { read: Schema<"ReadPage"> }) {
    const requests = read.requests ?? [];
    const full = read.members === read.cap;
    const last = read.chapter_list?.at(-1);

    const requestCount =
        (requests.length === 1
            ? "1 person asked to join."
            : requests.length + " people asked to join.") +
        " Only you see their answers, and each answer is deleted when you decide.";

    return (
        <div className="host-list">
            {full && (
                <div
                    className="host-full flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-(--warning-text) bg-(--warning-bg) inset-ring inset-ring-(--warning-border)"
                    role="status"
                >
                    <CircleAlert className="mt-0.5 flex-none" size={16} aria-hidden />
                    <span>
                        <strong className="font-semibold">All {read.cap} places are taken.</strong>{" "}
                        You can approve again when{" "}
                        <span className="hidden desktop:inline">
                            a member leaves or you remove someone.
                        </span>
                        <span className="desktop:hidden">someone leaves.</span> You can still
                        decline.
                    </span>
                </div>
            )}
            {!requests.length && (
                <EmptyState icon={UserPlus} title="No pending requests." role="status" />
            )}
            {requests.length > 0 && <p>{requestCount}</p>}
            {requests.map((request) => (
                <RequestCard key={request.user_id} read={read} request={request} full={full} />
            ))}
            {last && !last.open && (
                <small>
                    <span>
                        People can ask <span className="hidden desktop:inline">to join </span>until
                        chapter {last.n} opens on {date(last.opens_on)}.{" "}
                        <span className="hidden desktop:inline">
                            Someone you approve late gets every chapter that is already open.
                        </span>
                        <span className="desktop:hidden">Late members get every open chapter.</span>
                    </span>
                </small>
            )}
        </div>
    );
}
