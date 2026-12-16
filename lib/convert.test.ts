// @vitest-environment node
import { expect, test } from "vitest";

import { extractMarkdown } from "./convert";

const article = (head: string, body: string) =>
  `<html><head>${head}</head><body><nav>메뉴</nav><article><h1>제목</h1>${body}</article></body></html>`;
const paras =
  "<p>본문 첫 문단입니다. 추출기가 기사로 인식할 만큼 충분히 긴 문장을 넣습니다.</p><p>두 번째 문단도 마찬가지로 충분한 길이의 문장으로 채웁니다.</p>";

test("제목, 저자, 본문을 Markdown으로 추출한다", async () => {
  const out = await extractMarkdown(
    article('<title>제목</title><meta name="author" content="김하늘">', paras),
    "https://example.com/a",
  );
  expect(out.title).toBe("제목");
  expect(out.author).toBe("김하늘");
  expect(out.markdown).toContain("본문 첫 문단입니다");
});

test("저자가 없으면 빈 문자열", async () => {
  const out = await extractMarkdown(article("<title>제목</title>", paras), "https://example.com/a");
  expect(out.author).toBe("");
});

test("본문이 비면 extraction_failed", async () => {
  await expect(
    extractMarkdown("<html><body></body></html>", "https://example.com/"),
  ).rejects.toMatchObject({ code: "extraction_failed" });
});

test("본문의 script는 실행되지 않고 Markdown에도 남지 않는다", async () => {
  const g = globalThis as { __ran?: boolean };
  g.__ran = false;
  const out = await extractMarkdown(
    article("<title>t</title>", `${paras}<script>globalThis.__ran = true; window.__ran = true</script>`),
    "https://example.com/a",
  );
  expect(g.__ran).toBe(false);
  expect(out.markdown).not.toContain("__ran");
});
