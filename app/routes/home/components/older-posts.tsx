import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router";
import type { PostCardData } from "../../../api/types";
import { PostCard } from "../../../components/post-card";
import { fetchOlder } from "../api/feed";
import { OlderStatus } from "./older-status";

// Loads the next page when the end of the feed scrolls into view.
// Shows children after the last page.
export function OlderPosts({
    next: first,
    signedIn,
    children,
}: {
    next?: string;
    signedIn: boolean;
    children: ReactNode;
}) {
    const { search } = useLocation();

    const [older, setOlder] = useState<{ items: PostCardData[]; next?: string }>({
        items: [],
        next: first,
    });

    const end = useRef<HTMLDivElement>(null);

    const { mutate, isPending, isError } = useMutation({
        mutationFn: (cursor: string) => fetchOlder(signedIn, search, cursor),
        onSuccess: (feed) =>
            setOlder((previous) => ({
                items: [...previous.items, ...(feed.items ?? [])],
                next: feed.next,
            })),
    });

    useEffect(() => {
        if (!older.next || isPending || isError) {
            return;
        }

        const cursor = older.next;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    mutate(cursor);
                }
            },
            { rootMargin: "600px" },
        );

        observer.observe(end.current!);

        return () => observer.disconnect();
    }, [older.next, isPending, isError, mutate]);

    return (
        <>
            {older.items.map((post) => (
                <PostCard key={post.id} post={post} />
            ))}
            <OlderStatus failed={isError} pending={isPending} onRetry={() => mutate(older.next!)} />
            {older.next && <div ref={end} />}
            {!older.next && children}
        </>
    );
}
