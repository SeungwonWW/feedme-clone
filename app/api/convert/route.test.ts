// @vitest-environment node
import { expect, test, vi } from "vitest";

import { ConvertError } from "@/lib/errors";

const { convertUrl } = vi.hoisted(() => ({ convertUrl: vi.fn() }));
vi.mock("@/lib/convert", () => ({ convertUrl }));

import { POST } from "./route";

const call = (body: unknown) =>
  POST(
    new Request("http://app/api/convert", {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

test("성공하면 변환 결과를 돌려준다", async () => {
  convertUrl.mockResolvedValueOnce({ title: "T", author: "", url: "https://a.com/", markdown: "m" });
  const res = await call({ url: "https://a.com/" });
  expect(res.status).toBe(200);
  expect(await res.json()).toMatchObject({ title: "T", markdown: "m" });
});

test.each([
  ["invalid_url", 400],
  ["blocked_address", 400],
  ["not_html", 422],
  ["extraction_failed", 422],
  ["fetch_failed", 502],
] as const)("%s 는 한국어 메시지와 %i 상태로 돌려준다", async (code, status) => {
  convertUrl.mockRejectedValueOnce(new ConvertError(code));
  const res = await call({ url: "https://a.com/" });
  expect(res.status).toBe(status);
  const { error } = await res.json();
  expect(error.code).toBe(code);
  expect(error.title).toMatch(/[가-힣]/);
});

test("본문이 JSON이 아니거나 url이 문자열이 아니면 invalid_url", async () => {
  for (const body of ["not json", { url: 3 }, {}]) {
    const res = await call(body);
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("invalid_url");
  }
});

test("예상하지 못한 오류도 한국어 오류 응답으로 돌려준다", async () => {
  convertUrl.mockRejectedValueOnce(new Error("boom"));
  const res = await call({ url: "https://a.com/" });
  expect(res.status).toBe(502);
});
