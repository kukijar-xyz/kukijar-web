export async function loadMermaid(theme: "light" | "dark", previewSource = "") {
    const { default: mermaid } = await import("mermaid");
    const styles = getComputedStyle(document.documentElement);
    const token = (name: string) => styles.getPropertyValue(name).trim();

    // Dagre respects horizontal rank spacing without capping taller previews.
    const flowchart = {
        nodeSpacing: 22,
        rankSpacing: 24,
        padding: 8,
        diagramPadding: 4,
    };

    const horizontal = /^\s*(?:flowchart|graph)\s+(?:LR|RL)\b/.test(previewSource);

    mermaid.initialize({
        startOnLoad: false,
        securityLevel: "strict",
        suppressErrorRendering: true,
        theme: "base",
        fontFamily: token("--sans"),
        themeVariables: {
            darkMode: theme === "dark",
            primaryColor: token("--bg-card"),
            primaryBorderColor: token("--border-strong"),
            primaryTextColor: token("--text"),
            lineColor: token("--text-faint"),
            edgeLabelBackground: token("--bg-card"),
        },
        flowchart,
        ...(horizontal && {
            layout: "dagre",
            flowchart: { ...flowchart, rankSpacing: 83, minNodeWidth: 0 },
        }),
        themeCSS: ".node rect { rx: 8px; ry: 8px; } .node .label-container { filter: none; }",
    });

    return mermaid;
}
