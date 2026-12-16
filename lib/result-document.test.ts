import { describe, expect, test } from "vitest";

import {
  buildResultDocument,
  composeExport,
  fileNameFor,
  planLlmOpen,
  URL_PREFILL_LIMIT,
} from "./result-document";

const doc = {
  title: "File over app",
  author: "Steph Ango",
  url: "https://stephango.com/file-over-app",
  markdown: "본문입니다.",
};

describe("buildResultDocument", () => {
  test("제목, 저자와 출처 한 줄, 본문 순서로 만든다", () => {
    expect(buildResultDocument(doc)).toBe(
      "# File over app\n\nSteph Ango · https://stephango.com/file-over-app\n\n본문입니다.\n",
    );
  });

  test("저자가 없으면 출처만 쓰고 undefined를 보이지 않는다", () => {
    const out = buildResultDocument({ ...doc, author: "" });
    expect(out).toContain("\n\nhttps://stephango.com/file-over-app\n\n");
    expect(out).not.toContain("undefined");
    expect(out).not.toContain(" · ");
  });
});

describe("composeExport", () => {
  test("프롬프트를 고르면 빈 줄 하나로 이어 붙인다", () => {
    expect(composeExport("# T\n", "요약해줘")).toBe("요약해줘\n\n# T\n");
  });
  test("프롬프트가 없거나 공백이면 결과 문서만 나간다", () => {
    expect(composeExport("# T\n", "")).toBe("# T\n");
    expect(composeExport("# T\n", "   ")).toBe("# T\n");
  });
});

describe("fileNameFor", () => {
  test("제목에서 만들고 파일 이름에 못 쓰는 문자는 제거한다", () => {
    expect(fileNameFor('A/B: "C"?*<>|\\ d', "https://x.com")).toBe("AB C d.md");
  });
  test("제목이 없으면 도메인을 쓴다", () => {
    expect(fileNameFor("", "https://stephango.com/a")).toBe("stephango.com.md");
    expect(fileNameFor('///', "https://stephango.com/a")).toBe("stephango.com.md");
  });
  test("너무 긴 제목은 자른다", () => {
    expect(fileNameFor("가".repeat(200), "https://x.com").length).toBeLessThanOrEqual(83);
  });
});

describe("planLlmOpen", () => {
  test("짧은 글은 서비스별 ?q= 주소로 미리 채운다", () => {
    const gpt = planLlmOpen("chatgpt", "안녕 & 반가워");
    expect(gpt).toEqual({
      mode: "prefill",
      url: `https://chatgpt.com/?q=${encodeURIComponent("안녕 & 반가워")}`,
    });
    expect(planLlmOpen("claude", "hi")).toEqual({
      mode: "prefill",
      url: "https://claude.ai/new?q=hi",
    });
  });

  test("한도는 인코딩된 길이로 판단한다: 한글은 글자 수가 적어도 넘는다", () => {
    const korean = "가".repeat(Math.floor(URL_PREFILL_LIMIT / 9) + 100);
    expect(korean.length).toBeLessThan(URL_PREFILL_LIMIT);
    expect(planLlmOpen("chatgpt", korean).mode).toBe("clipboard");
    expect(planLlmOpen("chatgpt", "a".repeat(URL_PREFILL_LIMIT)).mode).toBe("prefill");
    expect(planLlmOpen("chatgpt", "a".repeat(URL_PREFILL_LIMIT + 1)).mode).toBe("clipboard");
  });

  test("클립보드 경로는 글 없이 서비스 주소만 연다", () => {
    expect(planLlmOpen("claude", "a".repeat(9000)).url).toBe("https://claude.ai/new");
    expect(planLlmOpen("chatgpt", "a".repeat(9000)).url).toBe("https://chatgpt.com/");
  });
});
