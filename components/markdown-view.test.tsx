import { render } from "@testing-library/react";
import { expect, test } from "vitest";

import { MarkdownView } from "./markdown-view";

test("원본 HTML과 위험한 링크는 DOM에 들어가지 않는다", () => {
  const { container } = render(
    <MarkdownView
      markdown={'<script>alert(1)</script>\n\n<img src=x onerror="alert(1)">\n\n[x](javascript:alert(1))\n\n**굵게**'}
    />,
  );
  expect(container.querySelector("script, img")).toBeNull();
  expect(container.innerHTML).not.toContain("onerror");
  expect(container.querySelector("a")?.getAttribute("href") ?? "").not.toMatch(/^javascript:/i);
  expect(container.querySelector("strong")).toHaveTextContent("굵게");
});
