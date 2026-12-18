export function JarIcon({ size, mask }: { size: number; mask: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <mask id={mask}>
          <rect width="100" height="100" fill="black" />
          <rect x="24" y="4" width="52" height="13" rx="4" fill="white" />
          <rect x="31" y="15" width="38" height="10" fill="white" />
          <rect x="12" y="22" width="76" height="74" rx="20" fill="white" />
          <circle cx="50" cy="60" r="25" fill="black" />
          <circle cx="71" cy="41" r="9" fill="white" />
          <circle cx="76" cy="52" r="6" fill="white" />
          <rect x="36" y="52" width="11" height="11" rx="2" fill="white" />
          <rect x="53" y="64" width="10" height="10" rx="2" fill="white" />
        </mask>
      </defs>
      <rect
        width="100"
        height="100"
        fill="currentColor"
        mask={`url(#${mask})`}
      />
    </svg>
  );
}
