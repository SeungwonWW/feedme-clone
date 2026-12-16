import { expect, test } from "vitest";

import { ConvertError } from "./errors";
import { parseTargetUrl } from "./target-url";

test("http와 https 주소는 URL로 돌려준다", () => {
  expect(parseTargetUrl("  https://example.com/a  ").href).toBe(
    "https://example.com/a",
  );
  expect(parseTargetUrl("http://example.com").protocol).toBe("http:");
});

test("형식이 틀린 입력은 invalid_url", () => {
  expect(() => parseTargetUrl("not a url")).toThrowError(ConvertError);
  try {
    parseTargetUrl("");
  } catch (e) {
    expect((e as ConvertError).code).toBe("invalid_url");
  }
});

test("http와 https가 아니면 unsupported_protocol", () => {
  try {
    parseTargetUrl("ftp://example.com/file");
    expect.unreachable();
  } catch (e) {
    expect((e as ConvertError).code).toBe("unsupported_protocol");
  }
});
