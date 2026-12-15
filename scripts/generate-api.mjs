import { mkdir, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
// Pinned source snapshot; update deliberately when the backend contract changes.
const source =
  "https://raw.githubusercontent.com/orkhan-huseyn/kukijar/71672053d65ef165d30a4964208630b5cd5998cb/api/openapi.yaml";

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
    "-o",
    "app/api/schema.d.ts",
  ],
  { stdio: "inherit" },
);
