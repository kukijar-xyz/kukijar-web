export function JarIcon({ size, mask }: { size: number; mask: string }) {
    return (
        <svg
            className="overflow-visible"
            width={size}
            height={size}
            viewBox="0 0 100 100"
            aria-hidden="true"
        >
            <defs>
                <mask id={mask} maskUnits="userSpaceOnUse" x="-20" y="-20" width="140" height="140">
                    <rect x="-20" y="-20" width="140" height="140" fill="black" />
                    <rect x="31" y="15" width="38" height="10" fill="white" />
                    <rect x="12" y="22" width="76" height="74" rx="20" fill="white" />
                    <rect
                        className="jar-lid"
                        x="24"
                        y="4"
                        width="52"
                        height="13"
                        rx="4"
                        fill="white"
                    />
                    <g className="jar-cookie">
                        <circle cx="50" cy="60" r="25" fill="black" />
                        <circle cx="71" cy="41" r="9" fill="white" />
                        <circle cx="76" cy="52" r="6" fill="white" />
                        <rect x="36" y="52" width="11" height="11" rx="2" fill="white" />
                        <rect x="53" y="64" width="10" height="10" rx="2" fill="white" />
                    </g>
                </mask>
            </defs>
            <rect
                x="-20"
                y="-20"
                width="140"
                height="140"
                fill="currentColor"
                mask={`url(#${mask})`}
            />
        </svg>
    );
}
