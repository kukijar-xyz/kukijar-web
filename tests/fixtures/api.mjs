// Browser tests use a separate port so the local demo can stay running.
process.env.MOCK_API_PORT = "9298";

await import("../../mocks/api.mjs");
