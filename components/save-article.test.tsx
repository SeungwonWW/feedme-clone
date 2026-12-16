import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { SaveArticle } from "./save-article";

const doc = { title: "T", author: "A", url: "https://a.com/x", markdown: "본문" };
const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

test("로그인하지 않았으면 저장 버튼 대신 로그인 안내가 보인다", () => {
  render(<SaveArticle signedIn={false} article={doc} />);
  expect(screen.queryByRole("button", { name: /저장/ })).toBeNull();
  expect(screen.getByRole("link", { name: /로그인/ })).toHaveAttribute(
    "href",
    expect.stringContaining("/auth/login"),
  );
});

test("저장을 누르면 결과 문서 네 필드만 보내고 저장됨과 목록 링크를 보인다", async () => {
  fetchMock.mockResolvedValue(Response.json({ id: "id-1" }));
  render(<SaveArticle signedIn article={{ ...doc }} />);
  fireEvent.click(screen.getByRole("button", { name: "저장" }));

  const [path, init] = fetchMock.mock.calls[0];
  expect(path).toBe("/api/saved-articles");
  expect(init.method).toBe("POST");
  expect(JSON.parse(init.body)).toEqual(doc);
  expect(await screen.findByText("저장했습니다")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "내 글 목록" })).toHaveAttribute("href", "/articles");
});

test("저장이 실패하면 오류를 보이고 다시 시도할 수 있다", async () => {
  fetchMock
    .mockResolvedValueOnce(Response.json({ error: { title: "저장하지 못했습니다", description: "잠시 뒤" } }, { status: 500 }))
    .mockResolvedValueOnce(Response.json({ id: "id-1" }));
  render(<SaveArticle signedIn article={doc} />);
  fireEvent.click(screen.getByRole("button", { name: "저장" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("저장하지 못했습니다");

  fireEvent.click(screen.getByRole("button", { name: "다시 시도" }));
  await waitFor(() => expect(screen.getByText("저장했습니다")).toBeInTheDocument());
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

test("네트워크 오류도 오류 상태로 보인다", async () => {
  fetchMock.mockRejectedValue(new Error("offline"));
  render(<SaveArticle signedIn article={doc} />);
  fireEvent.click(screen.getByRole("button", { name: "저장" }));
  expect(await screen.findByRole("alert")).toBeInTheDocument();
});
