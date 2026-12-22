import { mkdir, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";

// Pinned source snapshot; update deliberately when the backend contract changes.
const source =
    "https://raw.githubusercontent.com/kukijar-xyz/kukijar-api/13a16b2ea9d2b954e83f951cb0e6f8d5da6562fa/api/openapi.yaml";

const response = await fetch(source);

if (!response.ok) {
    throw new Error(`OpenAPI download failed: ${response.status}`);
}

await mkdir("api", { recursive: true });

await writeFile("api/openapi.yaml", await response.text());

execFileSync(
    "npx",
    [
        "--no-install",
        "openapi-typescript",
        "api/openapi.yaml",
        // A default is the server's, so a client may leave the field out.
        "--default-non-nullable=false",
        "-o",
        "app/api/schema.d.ts",
    ],
    { stdio: "inherit" },
);
