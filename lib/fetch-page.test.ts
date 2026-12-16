// @vitest-environment node
import http from "node:http";
import type { AddressInfo } from "node:net";

import { afterAll, beforeAll, describe, expect, test } from "vitest";

import type { ConvertError } from "./errors";
import { fetchPage } from "./fetch-page";

let server: http.Server;
let base: string;

beforeAll(async () => {
  server = http.createServer((req, res) => {
    const path = req.url ?? "/";
    if (path === "/ok") {
      res.setHeader("content-type", "text/html; charset=utf-8");
      res.end("<html><body>안녕</body></html>");
    } else if (path === "/pdf") {
      res.setHeader("content-type", "application/pdf");
      res.end("%PDF");
    } else if (path === "/500") {
      res.statusCode = 500;
      res.end("no");
    } else if (path === "/to-ok") {
      res.statusCode = 302;
      res.setHeader("location", "/ok");
      res.end();
    } else if (path === "/to-metadata") {
      res.statusCode = 302;
      res.setHeader("location", "http://169.254.169.254/latest/meta-data/");
      res.end();
    } else if (path === "/to-localhost") {
      res.statusCode = 302;
      res.setHeader("location", `http://localhost:${(server.address() as AddressInfo).port}/ok`);
      res.end();
    } else if (path === "/to-ftp") {
      res.statusCode = 302;
      res.setHeader("location", "ftp://example.com/x");
      res.end();
    } else if (path === "/huge") {
      res.setHeader("content-type", "text/html");
      res.write(Buffer.alloc(6 * 1024 * 1024, "a"));
      res.end();
    } else if (path === "/hang") {
      res.setHeader("content-type", "text/html");
      res.write("<html>");
    } else if (path === "/loop") {
      res.statusCode = 302;
      res.setHeader("location", "/loop");
      res.end();
    }
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => {
  server.closeAllConnections();
  server.close();
});

const opts = { exemptHosts: ["127.0.0.1"] };

async function codeOf(p: Promise<unknown>) {
  try {
    await p;
  } catch (e) {
    return (e as ConvertError).code;
  }
  return "no-error";
}

describe("fetchPage", () => {
  test("HTML 본문을 가져온다", async () => {
    const page = await fetchPage(`${base}/ok`, opts);
    expect(page.html).toContain("안녕");
  });

  test("같은 호스트 안의 리다이렉트는 따라간다", async () => {
    const page = await fetchPage(`${base}/to-ok`, opts);
    expect(page.finalUrl).toBe(`${base}/ok`);
  });

  test("예외 없이 localhost를 직접 요청하면 거부한다", async () => {
    expect(await codeOf(fetchPage(`${base}/ok`))).toBe("blocked_address");
    expect(await codeOf(fetchPage("http://localhost/"))).toBe("blocked_address");
    expect(await codeOf(fetchPage("http://169.254.169.254/"))).toBe("blocked_address");
  });

  test("메타데이터 주소나 localhost로 가는 리다이렉트는 거부한다", async () => {
    expect(await codeOf(fetchPage(`${base}/to-metadata`, opts))).toBe("blocked_address");
    expect(await codeOf(fetchPage(`${base}/to-localhost`, opts))).toBe("blocked_address");
  });

  test("http(s)가 아닌 곳으로의 리다이렉트는 거부한다", async () => {
    expect(await codeOf(fetchPage(`${base}/to-ftp`, opts))).toBe("unsupported_protocol");
  });

  test("HTML이 아닌 응답은 not_html", async () => {
    expect(await codeOf(fetchPage(`${base}/pdf`, opts))).toBe("not_html");
  });

  test("오류 응답은 fetch_failed", async () => {
    expect(await codeOf(fetchPage(`${base}/500`, opts))).toBe("fetch_failed");
  });

  test("크기 상한을 넘으면 too_large", async () => {
    expect(await codeOf(fetchPage(`${base}/huge`, opts))).toBe("too_large");
  });

  test("리다이렉트 반복은 끝낸다", async () => {
    expect(await codeOf(fetchPage(`${base}/loop`, opts))).toBe("fetch_failed");
  });

  test("존재하지 않는 도메인은 fetch_failed", async () => {
    expect(await codeOf(fetchPage("https://nope-does-not-exist.invalid/"))).toBe("fetch_failed");
  });
});

test("응답이 멈추면 timeout", async () => {
  expect(await codeOf(fetchPage(`${base}/hang`, { ...opts, timeoutMs: 300 }))).toBe("timeout");
});
