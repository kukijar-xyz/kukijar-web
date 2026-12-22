import { mkdir, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";

// Pinned source snapshot; update deliberately when the backend contract changes.
const source =
    "https://raw.githubusercontent.com/kukijar-xyz/kukijar-api/ef3561f4c9e9aa25c9f4ae23a5e949fd5eac614e/api/openapi.yaml";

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
