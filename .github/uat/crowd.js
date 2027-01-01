// 50 fans open a page every second, for 30 seconds. Run by k6.
import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  vus: 50,
  duration: "30s",
  thresholds: {
    checks: ["rate>0.99"], // at least 99 of 100 pages work
    http_req_duration: ["p(95)<500"], // 95 of 100 are faster than half a second
  },
};

const game = "/games/2025_22_SEA_NE";
const pages = ["/", game, `${game}/scoring`];

export default function () {
  const page = pages[Math.floor(Math.random() * pages.length)];
  const answer = http.get(`http://127.0.0.1:3001${page}`);
  check(answer, { "the page works": (a) => a.status === 200 });
  sleep(1);
}
