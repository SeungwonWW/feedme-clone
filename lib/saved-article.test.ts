import { describe, expect, test } from "vitest";

import {
  MAX_MARKDOWN_BYTES,
  parseSaveInput,
  isArticleId,
  formatSavedAt,
} from "./saved-article";

const valid = {
  title: "File over app",
  author: "Steph Ango",
  url: "https://stephango.com/file-over-app",
  markdown: "본문입니다.",
};

describe("parseSaveInput", () => {
  test("결과 문서 네 필드를 그대로 돌려준다", () => {
    expect(parseSaveInput(valid)).toEqual(valid);
  });

  test("#fragment만 다른 주소는 같은 글로 보고 fragment를 떼어 저장한다", () => {
    expect(parseSaveInput({ ...valid, url: "https://a.com/post#intro" }).url).toBe(
      "https://a.com/post",
    );
  });

  test("저자와 제목이 비어 있어도 저장할 수 있다", () => {
    expect(parseSaveInput({ ...valid, title: "", author: "" })).toMatchObject({
      title: "",
      author: "",
    });
  });

  test("저자나 제목이 없으면 빈 문자열로 채운다", () => {
    const { title, author, ...rest } = valid;
    void title;
    void author;
    expect(parseSaveInput(rest)).toMatchObject({ title: "", author: "" });
  });

  test.each([
    ["객체가 아님", "text"],
    ["null", null],
    ["url 없음", { ...valid, url: undefined }],
    ["url이 http(s)가 아님", { ...valid, url: "ftp://a.com/x" }],
    ["url 형식 오류", { ...valid, url: "not a url" }],
    ["본문 없음", { ...valid, markdown: undefined }],
    ["본문이 빈 문자열", { ...valid, markdown: "  " }],
    ["제목이 문자열이 아님", { ...valid, title: 3 }],
  ])("잘못된 입력은 거부한다: %s", (_name, body) => {
    expect(() => parseSaveInput(body)).toThrow();
  });

  test("본문이 변환 응답 한도(5MB)를 넘으면 거부한다", () => {
    const tooBig = "a".repeat(MAX_MARKDOWN_BYTES + 1);
    expect(() => parseSaveInput({ ...valid, markdown: tooBig })).toThrow();
    const ok = "a".repeat(MAX_MARKDOWN_BYTES);
    expect(parseSaveInput({ ...valid, markdown: ok }).markdown).toHaveLength(
      MAX_MARKDOWN_BYTES,
    );
  });

  test("한도는 글자 수가 아니라 바이트로 센다", () => {
    const hangul = "가".repeat(Math.floor(MAX_MARKDOWN_BYTES / 3) + 1);
    expect(() => parseSaveInput({ ...valid, markdown: hangul })).toThrow();
  });
});

describe("isArticleId", () => {
  test("uuid만 받아들인다", () => {
    expect(isArticleId("3f2b8a52-9c1e-4d6b-8a77-0b1c2d3e4f50")).toBe(true);
    expect(isArticleId("123")).toBe(false);
    expect(isArticleId("../etc")).toBe(false);
  });
});

describe("formatSavedAt", () => {
  test("한국 시간 기준 날짜와 시각으로 보인다", () => {
    expect(formatSavedAt("2026-12-16T00:05:00Z")).toBe("2026. 12. 16. 오전 9:05");
  });
});
