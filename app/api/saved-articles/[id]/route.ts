import { isArticleId } from "@/lib/saved-article";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const problem = (status: number, title: string, description: string) =>
  Response.json({ error: { title, description } }, { status });

/** 내 저장한 글을 지운다. 남의 글은 RLS 때문에 지울 행이 없어 404가 된다. */
export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) {
    return problem(401, "로그인이 필요합니다", "로그인한 뒤 다시 시도해 주세요.");
  }

  const { id } = await ctx.params;
  if (!isArticleId(id)) return problem(404, "글을 찾을 수 없습니다", "이미 삭제되었을 수 있습니다.");

  const { data: removed, error } = await supabase
    .from("saved_articles")
    .delete()
    .eq("id", id)
    .select("id");
  if (error) return problem(500, "삭제하지 못했습니다", "잠시 뒤 다시 시도해 주세요.");
  if (!removed?.length) return problem(404, "글을 찾을 수 없습니다", "이미 삭제되었을 수 있습니다.");
  return new Response(null, { status: 204 });
}
