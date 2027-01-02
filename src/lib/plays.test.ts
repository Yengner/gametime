import { describe, expect, it } from "vitest";
import { cleanDescription, downAndDistance, groupByQuarter, quarterName, scoringPlays, weekName } from "./plays";

describe("cleanDescription", () => {
  it("removes the clock and jersey numbers", () => {
    expect(cleanDescription("(12:02) 5-J.Myers 33 yard field goal")).toBe("J.Myers 33 yard field goal");
  });

  it("removes a clock under a minute", () => {
    expect(cleanDescription("(:16) 10-D.Maye kneels.")).toBe("D.Maye kneels.");
  });

  it("removes numbers after a position or team, and keeps yards", () => {
    expect(cleanDescription("Center-41-C.Stoll, PENALTY on SEA-27-T.Woolen, 5 yards (0-C.Gonzalez).")).toBe(
      "Center-C.Stoll, PENALTY on SEA-T.Woolen, 5 yards (C.Gonzalez).",
    );
  });

  it("handles hyphens and apostrophes in names", () => {
    expect(cleanDescription("11-J.Smith-Njigba (52-P.O'Connell).")).toBe("J.Smith-Njigba (P.O'Connell).");
  });

  it("removes the time from a timeout", () => {
    expect(cleanDescription("Timeout #1 by SEA at 04:21.")).toBe("Timeout #1 by SEA.");
  });
});

describe("scoringPlays", () => {
  it("finds the plays where either score changed", () => {
    const scores = [
      [0, 0],
      [3, 0],
      [3, 0],
      [3, 6],
      [3, 7],
    ];
    const plays = scores.map(([awayScore, homeScore], seq) => ({ seq, awayScore, homeScore }));
    expect([...scoringPlays(plays)]).toEqual([1, 3, 4]);
  });
});

describe("quarters and downs", () => {
  it("groups plays by quarter in the order given", () => {
    const groups = groupByQuarter([{ quarter: 5 }, { quarter: 4 }, { quarter: 4 }]);
    expect(groups.map((g) => [quarterName(g.quarter), g.plays.length])).toEqual([
      ["Overtime", 1],
      ["Quarter 4", 2],
    ]);
  });

  it("shows down and distance only when there is a down", () => {
    expect(downAndDistance({ down: 3, toGo: 4 })).toBe("3rd & 4");
    expect(downAndDistance({ down: null, toGo: 0 })).toBeNull();
  });
});

describe("weekName", () => {
  it("names the playoff rounds after week 18", () => {
    expect([1, 18, 19, 20, 21, 22].map(weekName)).toEqual([
      "Week 1",
      "Week 18",
      "Wild Card",
      "Divisional round",
      "Conference championships",
      "Super Bowl",
    ]);
  });
});
