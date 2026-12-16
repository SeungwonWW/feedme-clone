// @vitest-environment node
import { beforeEach, expect, test, vi } from "vitest";

const h = vi.hoisted(() => {
  const single = vi.fn();
  const select = vi.fn(() => ({ single }));
  const upsert = vi.fn(() => ({ select }));
  const from = vi.fn(() => ({ upsert }));
  const getClaims = vi.fn();
  return { single, select, upsert, from, getClaims };
});
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ from: h.from, auth: { getClaims: h.getClaims } }),
}));

import { POST } from "./route";

const doc = {
  title: "T",
  author: "A",
  url: "https://a.com/x",
  markdown: "본문",
};
const call = (body: unknown) =>
  POST(
    new Request("http://app/api/saved-articles", {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

beforeEach(() => {
  vi.clearAllMocks();
  h.getClaims.mockResolvedValue({ data: { claims: { sub: "user-1" } } });
  h.single.mockResolvedValue({ data: { id: "id-1" }, error: null });
});

test("로그인하지 않았으면 401이고 아무것도 저장하지 않는다", async () => {
  h.getClaims.mockResolvedValue({ data: null });
  const res = await call(doc);
  expect(res.status).toBe(401);
  expect(h.from).not.toHaveBeenCalled();
});

test("저장하면 로그인한 사용자 소유로 (user_id, url) 기준 upsert 한다", async () => {
  const res = await call(doc);
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ id: "id-1" });
  expect(h.from).toHaveBeenCalledWith("saved_articles");
  expect(h.upsert).toHaveBeenCalledWith(
    { user_id: "user-1", title: "T", author: "A", url: "https://a.com/x", markdown: "본문" },
    { onConflict: "user_id,url" },
  );
});

test("요청 본문의 user_id는 무시하고 검증된 사용자 id를 쓴다", async () => {
  await call({ ...doc, user_id: "someone-else" });
  expect(h.upsert).toHaveBeenCalledWith(
    expect.objectContaining({ user_id: "user-1" }),
    expect.anything(),
  );
});

test("본문이 JSON이 아니거나 검증에 실패하면 400이고 저장하지 않는다", async () => {
  for (const body of ["not json", { ...doc, url: "ftp://x" }, { ...doc, markdown: "" }]) {
    const res = await call(body);
    expect(res.status).toBe(400);
  }
  expect(h.upsert).not.toHaveBeenCalled();
});

test("저장소 오류는 500과 한국어 메시지로 돌려준다", async () => {
  h.single.mockResolvedValue({ data: null, error: { message: "boom" } });
  const res = await call(doc);
  expect(res.status).toBe(500);
  expect((await res.json()).error.title).toMatch(/[가-힣]/);
});
