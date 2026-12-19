import { spawn } from "node:child_process";
import { setTimeout } from "node:timers/promises";

const env = {
    ...process.env,
    NODE_ENV: "development",
    KUKIJAR_MOCK: "1",
    API_URL: "http://127.0.0.1:9198",
    APP_URL: "http://127.0.0.1:5173",
};

const children = [];

let stopping = false;

function stop(code = 0) {
    if (stopping) {
        return;
    }

    stopping = true;

    for (const child of children) {
        child.kill("SIGTERM");
    }

    process.exitCode = code;
}

function start(file, args = []) {
    const child = spawn(process.execPath, [file, ...args], {
        env,
        stdio: "inherit",
    });

    children.push(child);

    child.on("error", (error) => {
        console.error(error.message);
        stop(1);
    });

    child.on("exit", (code) => {
        if (!stopping) {
            stop(code || 1);
        }
    });

    return child;
}

process.on("SIGINT", () => stop());

process.on("SIGTERM", () => stop());

const mock = start("mocks/api.mjs");

let ready = false;

for (let attempt = 0; attempt < 50 && !stopping; attempt++) {
    await setTimeout(100);

    if (mock.exitCode !== null) {
        break;
    }

    try {
        const response = await fetch(env.API_URL + "/healthz", {
            signal: AbortSignal.timeout(500),
        });

        ready = response.ok;
    } catch {
        /* Wait for the local mock server to listen. */
    }

    if (ready) {
        break;
    }
}

if (!ready || stopping) {
    console.error(
        "Couldn't start the mock API on port 9198. Check whether that port is already in use.",
    );

    stop(1);
} else {
    start("node_modules/@react-router/dev/bin.cjs", [
        "dev",
        "--host",
        "127.0.0.1",
        "--port",
        "5173",
        "--strictPort",
    ]);

    console.log(
        "\nKukijar demo: http://127.0.0.1:5173/__demo\nFake data only. Restart this command to reset it. Ctrl+C stops both servers.\n",
    );
}
