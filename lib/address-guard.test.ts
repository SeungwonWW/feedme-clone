import { describe, expect, test } from "vitest";

import { isBlockedHostname, isBlockedIp } from "./address-guard";

describe("isBlockedIp", () => {
  test.each([
    "127.0.0.1",
    "10.1.2.3",
    "172.16.0.1",
    "172.31.255.255",
    "192.168.0.10",
    "169.254.169.254",
    "0.0.0.0",
    "100.64.0.1",
    "::1",
    "::",
    "fc00::1",
    "fd12:3456::1",
    "fe80::1",
    "::ffff:127.0.0.1",
    "::127.0.0.1",
    "::7f00:1",
    "::ffff:7f00:1",
    "::ffff:a9fe:a9fe",
  ])("%s 는 거부한다", (ip) => {
    expect(isBlockedIp(ip)).toBe(true);
  });

  test.each(["93.184.216.34", "172.32.0.1", "8.8.8.8", "2606:4700::1111"])(
    "%s 는 허용한다",
    (ip) => {
      expect(isBlockedIp(ip)).toBe(false);
    },
  );
});

describe("isBlockedHostname", () => {
  test.each([
    "localhost",
    "LOCALHOST.",
    "app.localhost",
    "printer.local",
    "metadata.google.internal",
    "127.0.0.1",
    "[::1]",
    "169.254.169.254",
  ])("%s 는 거부한다", (host) => {
    expect(isBlockedHostname(host)).toBe(true);
  });

  test("공개 도메인은 허용한다", () => {
    expect(isBlockedHostname("stephango.com")).toBe(false);
    expect(isBlockedHostname("8.8.8.8")).toBe(false);
  });
});
