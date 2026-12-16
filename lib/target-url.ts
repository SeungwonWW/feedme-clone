import { ConvertError } from "./errors";

/** 사용자가 입력한 문자열을 http(s) URL로 해석한다. 서버와 브라우저에서 함께 쓴다. */
export function parseTargetUrl(input: string): URL {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw new ConvertError("invalid_url");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new ConvertError("unsupported_protocol");
  }
  return url;
}
