import { parseSaveInput } from "@/lib/saved-article";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const problem = (status: number, title: string, description: string) =>
  Response.json({ error: { title, description } }, { status });

/** 결과 문서 한 건을 로그인한 사용자 소유로 저장한다. 같은 출처 URL이면 갱신한다. */
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return problem(401, "로그인이 필요합니다", "로그인한 뒤 다시 저장해 주세요.");

  let input;
  try {
    input = parseSaveInput(await request.json());
  } catch {
    return problem(400, "저장할 수 없는 글입니다", "변환 결과를 확인하고 다시 시도해 주세요.");
  }

  const { data: saved, error } = await supabase
    .from("saved_articles")
    .upsert({ user_id: userId, ...input }, { onConflict: "user_id,url" })
    .select("id")
    .single();
  if (error || !saved) {
    return problem(500, "저장하지 못했습니다", "잠시 뒤 다시 시도해 주세요.");
  }
  return Response.json({ id: saved.id }, { headers: { "cache-control": "no-store" } });
}
