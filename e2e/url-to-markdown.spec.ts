import { expect, test, type Page } from "@playwright/test";

const SHORT = {
  title: "File over app",
  author: "Steph Ango",
  url: "https://stephango.com/file-over-app",
  markdown: "## 소제목\n\n본문 문단입니다.\n\n<script>window.__pwned = true</script>\n\n<img src=x onerror=\"window.__pwned = true\">",
};
const LONG = { ...SHORT, author: "", markdown: "가나다라 ".repeat(1500) };

const EXPECTED_SHORT =
  "# File over app\n\nSteph Ango · https://stephango.com/file-over-app\n\n" +
  SHORT.markdown +
  "\n";

async function mockConvert(page: Page, payload: object) {
  await page.route("**/api/convert", (route) =>
    route.fulfill({ json: payload, headers: { "cache-control": "no-store" } }),
  );
}

async function convert(page: Page, url = SHORT.url) {
  await page.getByLabel("변환할 페이지 URL").fill(url);
  await page.getByRole("button", { name: "변환", exact: true }).click();
}

test.beforeEach(async ({ context, page }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => {
    const w = window as unknown as { __opened: string[] };
    w.__opened = [];
    window.open = ((u: string) => {
      w.__opened.push(String(u));
      return null;
    }) as typeof window.open;
  });
});

test("결과 화면: 제목, 저자, 본문이 보이고 script는 실행되지 않는다 (기준 1, 8)", async ({ page }) => {
  await mockConvert(page, SHORT);
  await page.goto("/");
  await convert(page);

  await expect(page.getByRole("heading", { level: 2, name: "File over app" })).toBeVisible();
  await expect(page.getByTestId("result-author")).toHaveText("Steph Ango");
  await expect(page.getByTestId("markdown-view")).toContainText("본문 문단입니다.");
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => (window as unknown as { __pwned?: boolean }).__pwned)).toBeUndefined();
  await expect(page.getByTestId("markdown-view").locator("script, img")).toHaveCount(0);
});

test("저자가 없으면 저자 자리가 비고 undefined가 보이지 않는다", async ({ page }) => {
  await mockConvert(page, { ...SHORT, author: "" });
  await page.goto("/");
  await convert(page);
  await expect(page.getByTestId("result-card")).toBeVisible();
  await expect(page.getByTestId("result-author")).toHaveCount(0);
  await expect(page.getByTestId("result-card")).not.toContainText("undefined");
});

test("지우기는 URL, 결과, 프롬프트, 직접 입력 문구를 모두 초기화한다 (기준 2)", async ({ page }) => {
  await mockConvert(page, SHORT);
  await page.goto("/");
  await convert(page);
  await page.getByRole("button", { name: "직접 입력" }).click();
  await page.getByLabel("직접 입력한 프롬프트").fill("핵심만");
  await page.getByRole("button", { name: "지우기" }).click();

  await expect(page.getByLabel("변환할 페이지 URL")).toHaveValue("");
  await expect(page.getByTestId("result-card")).toHaveCount(0);
  await expect(page.getByText("아직 변환한 페이지가 없습니다")).toBeVisible();

  await convert(page);
  await expect(page.getByRole("button", { name: "직접 입력" })).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "직접 입력" }).click();
  await expect(page.getByLabel("직접 입력한 프롬프트")).toHaveValue("");
});

test("복사하기와 다운로드는 같은 내용을 내고, 프롬프트가 앞에 붙는다 (기준 3, 4)", async ({ page }) => {
  await mockConvert(page, SHORT);
  await page.goto("/");
  await convert(page);

  await page.getByRole("button", { name: "복사하기" }).click();
  await expect(page.getByRole("button", { name: "복사됨" })).toBeVisible();
  expect(await readClipboard(page)).toBe(EXPECTED_SHORT);

  await page.getByRole("button", { name: "요약해줘" }).click();
  await page.getByRole("button", { name: /복사/ }).click();
  const withPrompt = "요약해줘\n\n" + EXPECTED_SHORT;
  await expect.poll(() => readClipboard(page)).toBe(withPrompt);

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: ".md 다운로드" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("File over app.md");
  const stream = await file.createReadStream();
  let content = "";
  for await (const chunk of stream) content += chunk;
  expect(content).toBe(withPrompt);
});

test("프리셋 선택·해제, 직접 입력 입력란, 새로고침 시 소거 (기준 5)", async ({ page }) => {
  await mockConvert(page, SHORT);
  await page.goto("/");
  await convert(page);

  const summary = page.getByRole("button", { name: "요약해줘" });
  const translate = page.getByRole("button", { name: "한국어로 번역해줘" });
  await summary.click();
  await expect(summary).toHaveAttribute("aria-pressed", "true");
  await translate.click();
  await expect(summary).toHaveAttribute("aria-pressed", "false");
  await expect(translate).toHaveAttribute("aria-pressed", "true");
  await translate.click();
  await expect(translate).toHaveAttribute("aria-pressed", "false");

  await page.getByRole("button", { name: "직접 입력" }).click();
  const custom = page.getByLabel("직접 입력한 프롬프트");
  await expect(custom).toBeVisible();
  await custom.fill("핵심 세 줄로");
  await page.getByRole("button", { name: /복사/ }).click();
  await expect.poll(() => readClipboard(page)).toMatch(/^핵심 세 줄로\n\n# File over app/);

  await page.reload();
  await expect(page.getByLabel("직접 입력한 프롬프트")).toHaveCount(0);
  await expect(page.getByLabel("변환할 페이지 URL")).toHaveValue("");
});

test("짧은 글은 ?q= 로 미리 채워 열고, 긴 글은 클립보드로 복사하고 안내한다 (기준 6)", async ({ page }) => {
  await mockConvert(page, SHORT);
  await page.goto("/");
  await convert(page);
  await page.getByRole("button", { name: "ChatGPT로 열기" }).click();
  await page.getByRole("button", { name: "Claude로 열기" }).click();
  const opened = await page.evaluate(() => (window as unknown as { __opened: string[] }).__opened);
  expect(opened[0]).toBe("https://chatgpt.com/?q=" + encodeURIComponent(EXPECTED_SHORT));
  expect(opened[1]).toBe("https://claude.ai/new?q=" + encodeURIComponent(EXPECTED_SHORT));

  await page.unroute("**/api/convert");
  await mockConvert(page, LONG);
  await convert(page);
  await page.getByRole("button", { name: "Claude로 열기" }).click();
  await expect(page.getByText("글이 길어 클립보드에 복사했습니다")).toBeVisible();
  await expect(page.getByText(/Claude 입력창에 붙여넣어 주세요/)).toBeVisible();
  const opened2 = await page.evaluate(() => (window as unknown as { __opened: string[] }).__opened);
  expect(opened2.at(-1)).toBe("https://claude.ai/new");
  const clip = await readClipboard(page);
  expect(clip.startsWith("# File over app")).toBe(true);
  expect(clip).toContain("가나다라");
});

test("잘못된 입력은 한국어 오류를 보이고 내보내기는 나타나지 않는다 (기준 7)", async ({ page }) => {
  await page.goto("/");
  for (const [input, message] of [
    ["not a url", "올바른 URL 형식이 아닙니다"],
    ["ftp://example.com/x", "http 또는 https 주소만"],
    ["http://localhost", "내부 네트워크 주소"],
    ["http://127.0.0.1", "내부 네트워크 주소"],
    ["http://169.254.169.254", "내부 네트워크 주소"],
  ] as const) {
    await convert(page, input);
    await expect(page.getByRole("alert").filter({ hasText: message })).toBeVisible();
    await expect(page.getByLabel("변환할 페이지 URL")).toHaveValue(input);
    await expect(page.getByRole("button", { name: "복사하기" })).toHaveCount(0);
  }
});

test("서버가 돌려준 오류 메시지를 보여 준다", async ({ page }) => {
  await page.route("**/api/convert", (route) =>
    route.fulfill({
      status: 422,
      json: { error: { code: "not_html", title: "HTML 페이지가 아닙니다", description: "PDF 같은 파일은 변환할 수 없습니다." } },
    }),
  );
  await page.goto("/");
  await convert(page, "https://example.com/a.pdf");
  await expect(page.getByRole("alert").filter({ hasText: "HTML 페이지가 아닙니다" })).toBeVisible();
  await expect(page.getByLabel("변환할 페이지 URL")).toHaveValue("https://example.com/a.pdf");
  await expect(page.getByRole("button", { name: "복사하기" })).toHaveCount(0);
});

test("변환 중에는 버튼이 비활성이고 요청은 한 번만 간다", async ({ page }) => {
  let calls = 0;
  await page.route("**/api/convert", async (route) => {
    calls++;
    await new Promise((r) => setTimeout(r, 600));
    await route.fulfill({ json: SHORT });
  });
  await page.goto("/");
  await page.getByLabel("변환할 페이지 URL").fill(SHORT.url);
  await page.getByLabel("변환할 페이지 URL").press("Enter");
  await expect(page.getByRole("button", { name: "변환 중…" })).toBeDisabled();
  await page.getByLabel("변환할 페이지 URL").press("Enter");
  await expect(page.getByTestId("result-card")).toBeVisible();
  expect(calls).toBe(1);
});

test("다크모드 토글은 라이트와 다크를 바꾸고 새로고침 후에도 유지된다 (기준 9)", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const html = page.locator("html");
  await expect(html).not.toHaveClass(/dark/);
  await page.getByRole("button", { name: "다크모드 전환" }).click();
  await expect(html).toHaveClass(/dark/);
  await page.reload();
  await expect(html).toHaveClass(/dark/);
  await page.getByRole("button", { name: "다크모드 전환" }).click();
  await expect(html).not.toHaveClass(/dark/);
});

test("첫 방문은 운영체제 설정을 따른다 (기준 9)", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/dark/);
});

test("모바일 폭에서도 모든 동작에 닿는다 (기준 10)", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await mockConvert(page, SHORT);
  await page.goto("/");
  await convert(page);
  for (const name of ["지우기", "요약해줘", "직접 입력", "복사하기", ".md 다운로드", "ChatGPT로 열기", "Claude로 열기", "다크모드 전환"]) {
    const el = page.getByRole("button", { name });
    await el.scrollIntoViewIfNeeded();
    await expect(el).toBeVisible();
    const box = await el.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(375);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

// Windows의 Chromium은 클립보드를 읽을 때 줄바꿈을 \r\n으로 바꿔 돌려준다.
async function readClipboard(page: Page) {
  return (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, "\n");
}
