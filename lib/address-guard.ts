import { isIP } from "node:net";

function ipv4Blocked(ip: string): boolean {
  const [a, b, c] = ip.split(".").map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 0 && c === 0) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

function ipv6Blocked(raw: string): boolean {
  const ip = raw.toLowerCase().replace(/^\[|\]$/g, "").split("%")[0];
  // IPv4 매핑 주소(::ffff:a.b.c.d, ::ffff:7f00:1)는 안쪽 IPv4로 판단한다.
  const mapped = ip.match(/^(?:::ffff:|64:ff9b::)(.+)$/);
  if (mapped) {
    const rest = mapped[1];
    if (isIP(rest) === 4) return ipv4Blocked(rest);
    const hex = rest.split(":");
    if (hex.length === 2) {
      const hi = parseInt(hex[0], 16);
      const lo = parseInt(hex[1], 16);
      return ipv4Blocked(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`);
    }
    return true;
  }
  if (ip === "::" || ip === "::1") return true;
  const first = parseInt(ip.split(":")[0] || "0", 16);
  return (
    first === 0 || // ::/8 예약 대역(IPv4 호환 주소 ::a.b.c.d 포함)
    (first & 0xfe00) === 0xfc00 || // fc00::/7 고유 로컬
    (first & 0xffc0) === 0xfe80 || // fe80::/10 링크 로컬
    (first & 0xff00) === 0xff00 // ff00::/8 멀티캐스트
  );
}

/** IP 주소 문자열이 로컬·사설·링크 로컬·메타데이터 등 공개되지 않은 대역인지 판단한다. */
export function isBlockedIp(ip: string): boolean {
  const version = isIP(ip.replace(/^\[|\]$/g, ""));
  if (version === 4) return ipv4Blocked(ip);
  if (version === 6) return ipv6Blocked(ip);
  return true;
}

/** 호스트 이름이나 IP 리터럴만 보고 거부할 수 있는 경우를 판단한다. DNS 결과는 따로 검사한다. */
export function isBlockedHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return true;
  }
  const bare = host.replace(/^\[|\]$/g, "");
  return isIP(bare) !== 0 && isBlockedIp(bare);
}
