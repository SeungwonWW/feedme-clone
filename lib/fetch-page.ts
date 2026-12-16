import { lookup as dnsLookup } from "node:dns";
import http from "node:http";
import https from "node:https";

import { isBlockedHostname, isBlockedIp } from "./address-guard";
import { ConvertError } from "./errors";
import { parseTargetUrl } from "./target-url";

const MAX_REDIRECTS = 5;
const MAX_BYTES = 5 * 1024 * 1024;
const TIMEOUT_MS = 10_000;

export interface FetchedPage {
  html: string;
  /** 리다이렉트를 모두 따라간 뒤의 최종 주소 */
  finalUrl: string;
}

export interface FetchPageOptions {
  /** 테스트에서만 쓴다. 이 호스트 이름은 주소 검사에서 제외한다. */
  exemptHosts?: string[];
  /** 테스트에서만 쓴다. 기본값은 10초. */
  timeoutMs?: number;
}

function decode(buffer: Buffer, contentType: string): string {
  const header = contentType.match(/charset=["']?([\w-]+)/i)?.[1];
  const sniffed = buffer
    .subarray(0, 2048)
    .toString("latin1")
    .match(/<meta[^>]+charset=["']?([\w-]+)/i)?.[1];
  const label = header ?? sniffed ?? "utf-8";
  try {
    return new TextDecoder(label).decode(buffer);
  } catch {
    return new TextDecoder("utf-8").decode(buffer);
  }
}

function requestOnce(
  url: URL,
  signal: AbortSignal,
  exempt: Set<string>,
): Promise<http.IncomingMessage> {
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (!exempt.has(host) && isBlockedHostname(host)) {
    return Promise.reject(new ConvertError("blocked_address"));
  }
  const client = url.protocol === "https:" ? https : http;
  return new Promise((resolve, reject) => {
    const req = client.request(
      url,
      {
        method: "GET",
        signal,
        headers: {
          "user-agent": "Mozilla/5.0 (compatible; FeedmeBot/1.0)",
          accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
          "accept-encoding": "identity",
          "accept-language": "ko,en;q=0.8",
        },
        // 연결 시점의 DNS 결과를 검사해, 공개 도메인이 사설 주소로 풀리는 경우와
        // 검사 이후 주소가 바뀌는 경우(DNS rebinding)를 함께 막는다.
        lookup: (hostname, options, callback) => {
          dnsLookup(hostname, { ...options, all: true }, (err, addresses) => {
            if (err) return callback(err, "", 4);
            const list = addresses as { address: string; family: number }[];
            if (
              !exempt.has(hostname) &&
              (list.length === 0 || list.some((a) => isBlockedIp(a.address)))
            ) {
              return callback(new ConvertError("blocked_address"), "", 4);
            }
            if (options.all) {
              (callback as unknown as (e: null, a: typeof list) => void)(
                null,
                list,
              );
            } else {
              callback(null, list[0].address, list[0].family);
            }
          });
        },
      },
      resolve,
    );
    req.on("error", reject);
    req.end();
  });
}

function toConvertError(err: unknown, signal: AbortSignal): ConvertError {
  if (err instanceof ConvertError) return err;
  const cause = (err as { cause?: unknown })?.cause;
  if (cause instanceof ConvertError) return cause;
  if (signal.aborted) return new ConvertError("timeout");
  return new ConvertError("fetch_failed");
}

/**
 * 사용자가 준 URL의 HTML을 가져온다. 로컬·사설 주소(리다이렉트 포함)는 거부하고,
 * 응답 크기와 대기 시간에 상한을 둔다.
 */
export async function fetchPage(
  input: string,
  options: FetchPageOptions = {},
): Promise<FetchedPage> {
  const exempt = new Set(options.exemptHosts ?? []);
  const signal = AbortSignal.timeout(options.timeoutMs ?? TIMEOUT_MS);
  let url = parseTargetUrl(input);

  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const res = await requestOnce(url, signal, exempt);
      const status = res.statusCode ?? 0;

      if (status >= 300 && status < 400 && res.headers.location) {
        res.resume();
        url = parseTargetUrl(new URL(res.headers.location, url).href);
        continue;
      }
      if (status < 200 || status >= 300) {
        res.resume();
        throw new ConvertError("fetch_failed");
      }

      const contentType = String(res.headers["content-type"] ?? "");
      if (!/\b(text\/html|application\/xhtml\+xml)\b/i.test(contentType)) {
        res.destroy();
        throw new ConvertError("not_html");
      }

      const chunks: Buffer[] = [];
      let total = 0;
      for await (const chunk of res) {
        total += (chunk as Buffer).length;
        if (total > MAX_BYTES) {
          res.destroy();
          throw new ConvertError("too_large");
        }
        chunks.push(chunk as Buffer);
      }
      return {
        html: decode(Buffer.concat(chunks), contentType),
        finalUrl: url.href,
      };
    }
    throw new ConvertError("fetch_failed");
  } catch (err) {
    throw toConvertError(err, signal);
  }
}

