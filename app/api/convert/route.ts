import { convertUrl } from "@/lib/convert";
import {
  ConvertError,
  ERROR_MESSAGES,
  type ConvertErrorCode,
} from "@/lib/errors";

export const runtime = "nodejs";

const STATUS: Record<ConvertErrorCode, number> = {
  invalid_url: 400,
  unsupported_protocol: 400,
  blocked_address: 400,
  not_html: 422,
  too_large: 422,
  extraction_failed: 422,
  fetch_failed: 502,
  timeout: 504,
};

function errorResponse(code: ConvertErrorCode) {
  return Response.json(
    { error: { code, ...ERROR_MESSAGES[code] } },
    { status: STATUS[code] },
  );
}

export async function POST(request: Request) {
  let url: unknown;
  try {
    url = ((await request.json()) as { url?: unknown }).url;
  } catch {
    return errorResponse("invalid_url");
  }
  if (typeof url !== "string") return errorResponse("invalid_url");

  try {
    return Response.json(await convertUrl(url), {
      headers: { "cache-control": "no-store" },
    });
  } catch (err) {
    return errorResponse(err instanceof ConvertError ? err.code : "fetch_failed");
  }
}
