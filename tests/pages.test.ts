// Builds the app, runs it and asks it for pages. The database must hold 2025_22_SEA_NE:
// cd worker && go run .
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import nextConfig from "../next.config";
import { databaseUrl, listPlays } from "../src/lib/db";
import { scoringPlays } from "../src/lib/plays";

const next = "node_modules/.bin/next";
const unreachable = "postgres://gametime:local-only@127.0.0.1:1/gametime";
const port = 3123;
const game = "/games/2025_22_SEA_NE";
let server: ChildProcess | undefined;

async function start(env: Record<string, string> = {}) {
  server = spawn(next, ["start", "--port", String(port)], {
    env: { ...process.env, NODE_ENV: "production", ...env },
    detached: true, // its own group, so stop() also ends the processes it starts
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  await new Promise<void>((resolve, reject) => {
    const read = (chunk: Buffer) => {
      output += chunk;
      if (output.includes("Ready")) resolve();
    };
    server!.stdout!.on("data", read);
    server!.stderr!.on("data", read);
    server!.on("exit", () => reject(new Error(`next start stopped:\n${output}`)));
  });
}

async function stop() {
  if (!server || server.exitCode !== null) return;
  const exited = new Promise((resolve) => server!.once("exit", resolve));
  process.kill(-server.pid!, "SIGTERM");
  await exited;
}

async function get(path: string) {
  const response = await fetch(`http://127.0.0.1:${port}${path}`);
  const body = await response.text();
  // React puts comments between pieces of text. Drop them, and the scripts.
  const html = body.replace(/<script\b[\s\S]*?<\/script>|<!-- -->/g, "");
  return { status: response.status, body, html };
}

// The build gets no database, so it fails if a page asks for one while building.
beforeAll(() => {
  execFileSync(next, ["build"], {
    env: { ...process.env, NODE_ENV: "production", DATABASE_URL: unreachable },
    stdio: "pipe",
  });
}, 180_000);

describe("with the database", () => {
  beforeAll(() => start(), 60_000);
  afterAll(stop);

  it("lists games with their score and a link", async () => {
    const { status, html } = await get("/");
    expect(status).toBe(200);
    expect(html).toContain(`href="${game}"`);
    expect(html).toContain("SEA 29 – 13 NE");
  });

  it("shows every play, newest first, grouped by quarter", async () => {
    const { status, html } = await get(game);
    expect(status).toBe(200);
    expect(html).toContain("SEA 29 – 13 NE</h1>");
    expect(html.match(/<li\b/g)).toHaveLength(193);
    expect([...html.matchAll(/Quarter \d/g)].map((m) => m[0])).toEqual([
      "Quarter 4",
      "Quarter 3",
      "Quarter 2",
      "Quarter 1",
    ]);
    expect(html.indexOf("END GAME")).toBeLessThan(html.indexOf("J.Myers 33 yard field goal"));
  });

  it("shows the clock, team, down and cleaned description", async () => {
    const { html } = await get(game);
    expect(html).toContain("15:00 · SEA · 1st &amp; 10");
    expect(html).toContain("K.Walker left end pushed ob");
    expect(html).not.toMatch(/\d-[A-Z]\.|\(\d*:\d\d\)|by (SEA|NE) at \d/);
  });

  it("marks the 12 scoring plays and shows the new score", async () => {
    expect(scoringPlays(await listPlays("2025_22_SEA_NE")).size).toBe(12);
    const { html } = await get(game);
    expect(html.match(/data-scoring="true"/g)).toHaveLength(12);
    expect(html).toContain("SEA 3 – 0 NE</p>");
  });

  it("credits nflverse and uses no Google Fonts", async () => {
    const { html } = await get("/");
    expect(html).toContain('href="https://github.com/nflverse/nflverse-data"');
    expect(html).toContain("CC BY 4.0");
    expect(html).not.toMatch(/Geist|fonts\.g/);
  });

  it("answers 404 for an unknown game", async () => {
    const { status, body } = await get("/games/nope");
    expect(status).toBe(404);
    expect(body).toContain("Page not found"); // drawn in the browser, from the scripts
  });
});

describe("with the database unreachable", () => {
  beforeAll(() => start({ DATABASE_URL: unreachable }), 60_000);
  afterAll(stop);

  it.each(["/", game])("answers 500 for %s", async (path) => {
    expect((await get(path)).status).toBe(500);
  });
});

describe("settings", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("falls back to the local database without DATABASE_URL", () => {
    vi.stubEnv("DATABASE_URL", "");
    expect(databaseUrl()).toBe("postgres://gametime:local-only@127.0.0.1:5434/gametime");
  });

  it("turns off Cache Components and partial prefetching", () => {
    expect(nextConfig).toMatchObject({ cacheComponents: false, partialPrefetching: false });
  });
});
