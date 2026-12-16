export async function loadMermaid(theme: "light" | "dark") {
  const { default: mermaid } = await import("mermaid");
  const styles = getComputedStyle(document.documentElement);
  const token = (name: string) => styles.getPropertyValue(name).trim();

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
    flowchart: {
      nodeSpacing: 22,
      rankSpacing: 24,
      padding: 8,
      diagramPadding: 4,
    },
    themeCSS:
      ".node rect { rx: 8px; ry: 8px; } .node .label-container { filter: none; }",
  });

  return mermaid;
}
