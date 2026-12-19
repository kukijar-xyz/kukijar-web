export function HostClosed({ reason }: { reason?: string }) {
    return (
        <p>
            {reason === "busy"
                ? "You already host a read."
                : "Hosting opens to full members with Steady or Trusted standing."}
        </p>
    );
}
