export type ConvertErrorCode =
  | "invalid_url"
  | "unsupported_protocol"
  | "blocked_address"
  | "fetch_failed"
  | "timeout"
  | "not_html"
  | "too_large"
  | "extraction_failed";

export const ERROR_MESSAGES: Record<
  ConvertErrorCode,
  { title: string; description: string }
> = {
  invalid_url: {
    title: "올바른 URL 형식이 아닙니다",
    description: "https://로 시작하는 주소를 붙여넣어 주세요.",
  },
  unsupported_protocol: {
    title: "http 또는 https 주소만 변환할 수 있습니다",
    description: "ftp:// 같은 다른 방식의 주소는 지원하지 않습니다.",
  },
  blocked_address: {
    title: "내부 네트워크 주소는 변환할 수 없습니다",
    description: "공개된 웹 페이지 URL을 입력해 주세요.",
  },
  fetch_failed: {
    title: "페이지를 가져오지 못했습니다",
    description:
      "사이트가 응답하지 않았거나 오류를 돌려줬습니다. URL이 맞는지 확인하고 잠시 뒤 다시 시도해 주세요.",
  },
  timeout: {
    title: "페이지를 가져오지 못했습니다",
    description:
      "사이트의 응답이 너무 오래 걸렸습니다. 잠시 뒤 다시 시도해 주세요.",
  },
  not_html: {
    title: "HTML 페이지가 아닙니다",
    description: "PDF 같은 파일은 변환할 수 없습니다. 웹 페이지 URL을 입력해 주세요.",
  },
  too_large: {
    title: "페이지가 너무 큽니다",
    description: "변환할 수 있는 크기를 넘었습니다. 다른 페이지를 입력해 주세요.",
  },
  extraction_failed: {
    title: "본문을 추출하지 못했습니다",
    description:
      "로그인이 필요하거나 자바스크립트로 본문을 그리는 페이지일 수 있습니다.",
  },
};

export class ConvertError extends Error {
  constructor(readonly code: ConvertErrorCode) {
    super(code);
  }
}
