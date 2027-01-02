// Builds the app, runs it and asks it for pages. The database must hold 2025_22_SEA_NE:
// cd worker && go run . -file testdata/super_bowl.csv.gz
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
import { Client } from "pg";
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
  return { status: response.status, headers: response.headers, body, html };
}

// The list of games is saved on disk, where it outlives the server and the build.
const forgetSavedList = () => rmSync(".next/cache/fetch-cache", { recursive: true, force: true });

// The build gets no database, so it fails if a page asks for one while building.
beforeAll(() => {
  execFileSync(next, ["build"], {
    env: { ...process.env, NODE_ENV: "production", DATABASE_URL: unreachable },
    stdio: "pipe",
  });
}, 180_000);

describe("with the database", () => {
  beforeAll(() => {
    forgetSavedList();
    return start();
  }, 60_000);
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

  it("links the game page to the scoring page", async () => {
    const { html } = await get(game);
    expect(html).toMatch(new RegExp(`<a[^>]*href="${game}/scoring"[^>]*>Scoring plays</a>`));
  });

  it("lists only the 12 scoring plays, oldest first", async () => {
    const { status, html } = await get(`${game}/scoring`);
    expect(status).toBe(200);
    expect(html).toContain("SEA 29 – 13 NE</h1>");
    expect(html).toMatch(new RegExp(`<a[^>]*href="${game}"`));
    const plays = html.match(/<li\b[\s\S]*?<\/li>/g) ?? [];
    expect(plays).toHaveLength(12);
    expect(plays[0]).toContain("Quarter 1 · 12:02 · SEA");
    expect(plays[0]).toContain("J.Myers 33 yard field goal");
    expect(plays[0]).toContain("SEA 3 – 0 NE");
    expect(plays[11]).toContain("SEA 29 – 13 NE");
    expect(html).not.toContain("TWO-POINT CONVERSION ATTEMPT");
    expect(html).not.toContain("No scores yet.");
  });

  it.each(["/", game, `${game}/scoring`])("has a header and emphasizes the winner on %s", async (path) => {
    const { html } = await get(path);
    expect(html).toMatch(/<header\b[^>]*><a[^>]*href="\/"[^>]*>GameTime<\/a><\/header>/);
    expect(html).toMatch(/data-winner="true"[^>]*><span[^>]*>SEA</);
    expect(html).not.toMatch(/data-winner="true"[^>]*><span[^>]*>NE</);
  });

  it("serves its own two fonts", async () => {
    const { body } = await get("/");
    const fonts = new Set(body.match(/\/_next\/static\/media\/[^"\\]+\.woff2/g));
    expect(fonts.size).toBe(2);
    for (const font of fonts) expect((await fetch(`http://127.0.0.1:${port}${font}`)).status).toBe(200);
  });

  it("keeps quarter headings visible while scrolling", async () => {
    const { html } = await get(game);
    expect(html.match(/<h2[^>]*class="[^"]*\bsticky\b/g)).toHaveLength(4);
  });

  it("answers 404 for the scoring page of an unknown game", async () => {
    const { status, body } = await get("/games/nope/scoring");
    expect(status).toBe(404);
    expect(body).toContain("Page not found");
  });

  it.each([game, `${game}/scoring`, "/teams/SEA", "/weeks/2025/22"])("saves %s for 10 seconds", async (path) => {
    await get(path);
    const { headers } = await get(path);
    expect(headers.get("x-nextjs-cache")).toBe("HIT");
    expect(headers.get("cache-control")).toBe("s-maxage=10, stale-while-revalidate=3590");
  });

  it("makes the home page on every visit", async () => {
    const { headers } = await get("/");
    expect(headers.get("cache-control")).toContain("no-store");
  });

  it("shows SEA's one game as won, with a link", async () => {
    const { status, html } = await get("/teams/SEA");
    expect(status).toBe(200);
    expect(html).toMatch(/<h1[^>]*>SEA<\/h1>/);
    const rows = html.match(/<li\b[\s\S]*?<\/li>/g) ?? [];
    expect(rows).toHaveLength(1);
    expect(rows[0]).toContain(`href="${game}"`);
    expect(rows[0]).toContain(">NE<");
    expect(rows[0]).toContain(">Won 29 – 13<");
  });

  it("shows the same game as lost for NE", async () => {
    const { html } = await get("/teams/NE");
    expect(html).toMatch(/<h1[^>]*>NE<\/h1>/);
    expect(html).toContain(`href="${game}"`);
    expect(html).toContain(">SEA<");
    expect(html).toContain(">Lost 13 – 29<");
  });

  it("links the game page to both teams, between the scoreboard and the scoring link", async () => {
    const { html } = await get(game);
    const under = html.slice(html.indexOf("data-winner"), html.indexOf("Scoring plays"));
    expect(under).toMatch(/<a[^>]*href="\/teams\/SEA"/);
    expect(under).toMatch(/<a[^>]*href="\/teams\/NE"/);
  });

  it("answers 404 for a team with no games, and for small letters", async () => {
    expect((await get("/teams/SEA")).status).toBe(200); // saved, and must not answer for "sea"
    for (const path of ["/teams/nope", "/teams/sea"]) {
      const { status, body } = await get(path);
      expect(status).toBe(404);
      expect(body).toContain("Page not found");
    }
  });

  it("links the game page back to its week", async () => {
    const { html } = await get(game);
    expect(html).toMatch(/<a[^>]*href="\/weeks\/2025\/22"[^>]*>← Super Bowl<\/a>/);
    expect(html).not.toContain("All games");
  });

  it("answers ok on /healthz", async () => {
    const { status, body } = await get("/healthz");
    expect(status).toBe(200);
    expect(body).toBe("ok");
  });
});

describe("the saved list of games", () => {
  const id = "test_saved_list";
  const client = new Client({ connectionString: databaseUrl() });
  const remove = () => client.query("DELETE FROM games WHERE id = $1", [id]);

  beforeAll(async () => {
    await client.connect();
    await remove(); // in case an earlier run was stopped halfway
    forgetSavedList();
    await start();
  }, 60_000);

  afterAll(async () => {
    await stop();
    await remove();
    await client.end();
    forgetSavedList();
  });

  it("is reused for 10 seconds, then read again", async () => {
    const link = `href="/games/${id}"`;
    expect((await get("/")).html).not.toContain(link);
    await client.query(
      "INSERT INTO games (id, season, week, away, home, played_on) VALUES ($1, $2, $3, $4, $5, $6)",
      [id, 2999, 1, "AAA", "BBB", "2999-01-01"],
    );
    expect((await get("/")).html).not.toContain(link);
    await vi.waitFor(async () => expect((await get("/")).html).toContain(link), { timeout: 20_000, interval: 1000 });
  }, 30_000);
});

describe("with a game that has no scores", () => {
  const id = "test_no_scores";
  const client = new Client({ connectionString: databaseUrl() });
  const remove = () => client.query("DELETE FROM games WHERE id = $1", [id]); // and its plays

  beforeAll(async () => {
    await client.connect();
    await remove(); // in case an earlier run was stopped halfway
    await client.query(
      "INSERT INTO games (id, season, week, away, home, played_on) VALUES ($1, $2, $3, $4, $5, $6)",
      [id, 2000, 1, "AAA", "BBB", "2000-01-01"],
    );
    await client.query(
      `INSERT INTO plays (game_id, seq, quarter, clock, to_go, spot, kind, away_score, home_score, description)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [id, 1, 1, "15:00", 0, "", "", 0, 0, "GAME"],
    );
    await start();
  }, 60_000);

  afterAll(async () => {
    await stop();
    await remove();
    await client.end();
  });

  it("says there are no scores yet", async () => {
    const { status, html } = await get(`/games/${id}/scoring`);
    expect(status).toBe(200);
    expect(html).toContain("No scores yet.");
    expect(html).not.toMatch(/<li\b/);
    expect(html).not.toContain("data-winner"); // 0 – 0 is a tie
  });
});

describe("with a team that has two games", () => {
  const ids = ["test_team_old", "test_team_new"];
  const client = new Client({ connectionString: databaseUrl() });
  const remove = () => client.query("DELETE FROM games WHERE id = ANY($1)", [ids]); // and their plays

  beforeAll(async () => {
    await client.connect();
    await remove(); // in case an earlier run was stopped halfway
    // TTA is away and loses the old game, then is at home and ties the new one.
    for (const [id, away, home, playedOn, awayScore, homeScore] of [
      [ids[0], "TTA", "TTB", "2000-01-01", 3, 7],
      [ids[1], "TTC", "TTA", "2001-01-01", 10, 10],
    ]) {
      await client.query(
        "INSERT INTO games (id, season, week, away, home, played_on) VALUES ($1, $2, $3, $4, $5, $6)",
        [id, 2000, 1, away, home, playedOn],
      );
      await client.query(
        `INSERT INTO plays (game_id, seq, quarter, clock, to_go, spot, kind, away_score, home_score, description)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [id, 1, 4, "0:00", 0, "", "", awayScore, homeScore, "END GAME"],
      );
    }
    await start();
  }, 60_000);

  afterAll(async () => {
    await stop();
    await remove();
    await client.end();
  });

  it("lists them newest first, with the team's score first", async () => {
    const { html } = await get("/teams/TTA");
    const rows = html.match(/<li\b[\s\S]*?<\/li>/g) ?? [];
    expect(rows).toHaveLength(2);
    expect(rows[0]).toContain(">TTC<");
    expect(rows[0]).toContain(">Tied 10 – 10<");
    expect(rows[1]).toContain(">TTB<");
    expect(rows[1]).toContain(">Lost 3 – 7<");
  });
});

describe("with weeks of made-up seasons", () => {
  // The older season has the higher week number.
  const made = [
    ["test_week_old", 2997, 22],
    ["test_week_1", 2998, 1],
    ["test_week_2", 2998, 2],
    ["test_week_19", 2998, 19],
  ] as const;
  const client = new Client({ connectionString: databaseUrl() });
  const remove = () => client.query("DELETE FROM games WHERE id = ANY($1)", [made.map(([id]) => id)]);
  const weekNav = (html: string) => html.match(/<nav\b[^>]*aria-label="Weeks"[\s\S]*?<\/nav>/)![0];
  const links = (html: string) => weekNav(html).match(/<a\b[\s\S]*?<\/a>/g) ?? [];
  const gameLinks = (html: string) => [...html.matchAll(/href="\/games\/([^"]+)"/g)].map((m) => m[1]);

  beforeAll(async () => {
    await client.connect();
    await remove(); // in case an earlier run was stopped halfway
    for (const [id, season, week] of made) {
      await client.query(
        "INSERT INTO games (id, season, week, away, home, played_on) VALUES ($1, $2, $3, $4, $5, $6)",
        [id, season, week, "TWA", "TWB", `${season}-01-01`],
      );
    }
    forgetSavedList();
    await start();
  }, 60_000);

  afterAll(async () => {
    await stop();
    await remove();
    await client.end();
    forgetSavedList();
  });

  it.each([
    ["/", "test_week_19", "Wild Card", "/weeks/2998/19"],
    ["/weeks/2998/19", "test_week_19", "Wild Card", "/weeks/2998/19"],
    ["/weeks/2998/2", "test_week_2", "Week 2", "/weeks/2998/2"],
  ])("shows one week on %s", async (path, id, name, current) => {
    const { status, html } = await get(path);
    expect(status).toBe(200);
    expect(html).toMatch(new RegExp(`<h1[^>]*>${name} <span[^>]*>2998</span></h1>`));
    expect(gameLinks(html)).toEqual([id]);
    expect(links(html).map((a) => a.match(/href="([^"]+)"/)![1])).toEqual([
      "/weeks/2998/1",
      "/weeks/2998/2",
      "/weeks/2998/19",
    ]);
    const marked = links(html).filter((a) => a.includes('aria-current="page"'));
    expect(marked).toHaveLength(1);
    expect(marked[0]).toContain(`href="${current}"`);
    expect(marked[0]).toContain(`>${name}</a>`);
  });

  it("wraps the week links and makes them easy to tap", async () => {
    const { html } = await get("/");
    expect(weekNav(html)).toMatch(/<ul[^>]*class="[^"]*\bflex-wrap\b/);
    for (const link of links(html)) expect(link).toMatch(/class="[^"]*\bmin-h-11\b[^"]*\bmin-w-11\b/);
  });

  it.each(["/weeks/2998/3", "/weeks/2996/1", "/weeks/2026/abc", "/weeks/abc/1", "/weeks/2998/99999999999"])(
    "answers 404 for %s",
    async (path) => {
      const { status, body } = await get(path);
      expect(status).toBe(404);
      expect(body).toContain("Page not found");
    },
  );
});

describe("with the database unreachable", () => {
  beforeAll(() => {
    forgetSavedList();
    return start({ DATABASE_URL: unreachable });
  }, 60_000);
  afterAll(stop);

  // Nothing here was saved: no list of games, and nobody has opened this game.
  it.each(["/", "/games/never_opened", "/games/never_opened/scoring", "/teams/never_opened", "/weeks/1/1"])("answers 500 for %s", async (path) => {
    expect((await get(path)).status).toBe(500);
  });

  it("answers ok on /healthz", async () => {
    const { status, body } = await get("/healthz");
    expect(status).toBe(200);
    expect(body).toBe("ok");
  });
});

describe("when the database goes down after a visit", () => {
  const paths = ["/", game, `${game}/scoring`, "/teams/SEA", "/weeks/2025/22"];
  const before = new Map<string, string>();
  const main = (html: string) => html.match(/<main\b[\s\S]*<\/main>/)![0];

  beforeAll(async () => {
    await start();
    for (const path of paths) before.set(path, main((await get(path)).html));
    await stop();
    await start({ DATABASE_URL: unreachable }); // what was saved is still on disk
  }, 60_000);
  afterAll(stop);

  it.each(paths)("still shows %s", async (path) => {
    const { status, html } = await get(path);
    expect(status).toBe(200);
    expect(main(html)).toBe(before.get(path));
  });
});

describe("settings", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("falls back to the local database without DATABASE_URL", () => {
    vi.stubEnv("DATABASE_URL", "");
    expect(databaseUrl()).toBe("postgres://gametime:local-only@127.0.0.1:5434/gametime");
  });

  it("lets the node user write to .next in the image", () => {
    const dockerfile = readFileSync("Dockerfile", "utf8");
    expect(dockerfile).toContain("COPY --from=build --chown=node:node /app/next-output ./.next\n");
    expect(dockerfile).toContain("COPY --from=build --chown=node:node /app/.next/static ./.next/static\n");
  });

  it("turns off Cache Components and partial prefetching", () => {
    expect(nextConfig).toMatchObject({ cacheComponents: false, partialPrefetching: false });
  });
});
