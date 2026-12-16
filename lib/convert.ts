import { Defuddle } from "defuddle/node";
import { JSDOM, VirtualConsole } from "jsdom";

import { ConvertError } from "./errors";
import { fetchPage, type FetchPageOptions } from "./fetch-page";

export interface ConvertedPage {
  title: string;
  author: string;
  url: string;
  markdown: string;
}

/** HTML 문자열에서 본문을 Markdown으로 추출한다. 스크립트는 실행하지 않는다. */
export async function extractMarkdown(
  html: string,
  url: string,
): Promise<{ title: string; author: string; markdown: string }> {
  const virtualConsole = new VirtualConsole();
  const dom = new JSDOM(html, { url, virtualConsole });
  const result = await Defuddle(dom, url, { markdown: true });
  const markdown = (result.content ?? "").trim();
  if (!markdown) throw new ConvertError("extraction_failed");
  return {
    title: (result.title ?? "").trim(),
    author: (result.author ?? "").trim(),
    markdown,
  };
}

export async function convertUrl(
  input: string,
  options?: FetchPageOptions,
): Promise<ConvertedPage> {
  const { html, finalUrl } = await fetchPage(input, options);
  try {
    const extracted = await extractMarkdown(html, finalUrl);
    return { ...extracted, url: finalUrl };
  } catch (err) {
    if (err instanceof ConvertError) throw err;
    throw new ConvertError("extraction_failed");
  }
}
