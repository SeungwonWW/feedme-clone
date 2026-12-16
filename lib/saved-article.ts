import { parseTargetUrl } from "./target-url";

/** 변환이 받는 응답 한도(5MB)를 그대로 따른다. */
export const MAX_MARKDOWN_BYTES = 5 * 1024 * 1024;

export interface SaveInput {
  title: string;
  author: string;
  url: string;
  markdown: string;
}

export class SaveInputError extends Error {}

function optionalText(value: unknown): string {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") throw new SaveInputError("text expected");
  return value.trim();
}

/** 저장 요청 본문을 검증해 결과 문서 네 필드로 만든다. */
export function parseSaveInput(body: unknown): SaveInput {
  if (typeof body !== "object" || body === null) {
    throw new SaveInputError("object expected");
  }
  const b = body as Record<string, unknown>;
  if (typeof b.url !== "string") throw new SaveInputError("url expected");
  let url: string;
  try {
    const parsed = parseTargetUrl(b.url);
    // 같은 페이지의 #fragment만 다른 주소가 두 항목이 되지 않게 뗀다.
    parsed.hash = "";
    url = parsed.href;
  } catch {
    throw new SaveInputError("invalid url");
  }
  if (typeof b.markdown !== "string" || !b.markdown.trim()) {
    throw new SaveInputError("markdown expected");
  }
  if (new TextEncoder().encode(b.markdown).length > MAX_MARKDOWN_BYTES) {
    throw new SaveInputError("markdown too large");
  }
  return {
    title: optionalText(b.title),
    author: optionalText(b.author),
    url,
    markdown: b.markdown,
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isArticleId(value: string): boolean {
  return UUID.test(value);
}

export function formatSavedAt(iso: string): string {
  return new Date(iso).toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
