export interface ResultDocumentInput {
  title: string;
  author: string;
  url: string;
  markdown: string;
}

export type LlmService = "chatgpt" | "claude";

export const PROMPT_PRESETS = [
  "요약해줘",
  "한국어로 번역해줘",
  "쉽게 설명해줘",
] as const;

/**
 * ?q= 로 입력창을 미리 채울 때 허용하는, 인코딩된 글의 길이 한도.
 * chatgpt.com은 인코딩 후 32,000자까지 HTTP 수준에서 받았지만(2026-12 확인), 입력창이
 * 실제로 채워지는 한도는 공개되어 있지 않고 claude.ai는 봇 차단(403)으로 확인하지 못했다.
 * 일반적인 URL 길이 한도(8KB 안팎)에 맞춘 보수적인 값을 쓴다.
 */
export const URL_PREFILL_LIMIT = 8000;

const LLM_ENDPOINTS: Record<LlmService, string> = {
  chatgpt: "https://chatgpt.com/?q=",
  claude: "https://claude.ai/new?q=",
};

export function domainOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

/** 제목(H1), 저자와 출처 한 줄, 본문 순서의 결과 문서. */
export function buildResultDocument(d: ResultDocumentInput): string {
  const title = d.title || domainOf(d.url);
  const byline = [d.author, d.url].filter(Boolean).join(" · ");
  return `# ${title}\n\n${byline}\n\n${d.markdown}\n`;
}

/** 프롬프트가 있으면 결과 문서 앞에 프롬프트와 빈 줄 하나를 붙인다. */
export function composeExport(resultDocument: string, prompt: string): string {
  const p = prompt.trim();
  return p ? `${p}\n\n${resultDocument}` : resultDocument;
}

/** 페이지 제목에서 .md 파일 이름을 만든다. 제목이 없으면 도메인을 쓴다. */
export function fileNameFor(title: string, url: string): string {
  const base = (title || domainOf(url))
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[. ]+$/, "")
    .slice(0, 80)
    .trim();
  return `${base || domainOf(url) || "document"}.md`;
}

export type LlmOpenPlan =
  | { mode: "prefill"; url: string }
  | { mode: "clipboard"; url: string };

/** 인코딩된 길이가 한도 안이면 ?q= 로 미리 채우고, 넘치면 클립보드 경로로 보낸다. */
export function planLlmOpen(
  service: LlmService,
  text: string,
  limit: number = URL_PREFILL_LIMIT,
): LlmOpenPlan {
  const endpoint = LLM_ENDPOINTS[service];
  const encoded = encodeURIComponent(text);
  if (encoded.length <= limit) {
    return { mode: "prefill", url: endpoint + encoded };
  }
  return { mode: "clipboard", url: endpoint.replace(/\?q=$/, "") };
}
