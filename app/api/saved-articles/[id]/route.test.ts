// @vitest-environment node
import { beforeEach, expect, test, vi } from "vitest";

const h = vi.hoisted(() => {
  const select = vi.fn();
  const eq = vi.fn(() => ({ select }));
  const del = vi.fn(() => ({ eq }));
  const from = vi.fn(() => ({ delete: del }));
  const getClaims = vi.fn();
  return { select, eq, del, from, getClaims };
});
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ from: h.from, auth: { getClaims: h.getClaims } }),
}));

import { DELETE } from "./route";

const ID = "3f2b8a52-9c1e-4d6b-8a77-0b1c2d3e4f50";
const call = (id: string) =>
  DELETE(new Request(`http://app/api/saved-articles/${id}`, { method: "DELETE" }), {
    params: Promise.resolve({ id }),
  });

beforeEach(() => {
  vi.clearAllMocks();
  h.getClaims.mockResolvedValue({ data: { claims: { sub: "user-1" } } });
  h.select.mockResolvedValue({ data: [{ id: ID }], error: null });
});

test("로그인하지 않았으면 401이고 삭제하지 않는다", async () => {
  h.getClaims.mockResolvedValue({ data: null });
  expect((await call(ID)).status).toBe(401);
  expect(h.from).not.toHaveBeenCalled();
});

test("내 글이면 id로 삭제하고 204를 돌려준다", async () => {
  const res = await call(ID);
  expect(res.status).toBe(204);
  expect(h.eq).toHaveBeenCalledWith("id", ID);
});

test("지울 행이 없으면(남의 글이거나 이미 삭제) 404다", async () => {
  h.select.mockResolvedValue({ data: [], error: null });
  expect((await call(ID)).status).toBe(404);
});

test("uuid가 아닌 id는 저장소를 거치지 않고 404다", async () => {
  expect((await call("../1")).status).toBe(404);
  expect(h.from).not.toHaveBeenCalled();
});

test("저장소 오류는 500이다", async () => {
  h.select.mockResolvedValue({ data: null, error: { message: "boom" } });
  expect((await call(ID)).status).toBe(500);
});
