import { FileTextIcon } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { DeleteArticle } from "@/components/delete-article";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { domainOf } from "@/lib/result-document";
import { formatSavedAt } from "@/lib/saved-article";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "내 글 | Feedme" };

export default async function ArticlesPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/auth/login?next=%2Farticles");

  const { data, error } = await supabase
    .from("saved_articles")
    .select("id, title, url, saved_at")
    .order("saved_at", { ascending: false });
  // 불러오지 못하면 error.tsx가 오류 상태와 다시 시도를 보여 준다.
  if (error) throw new Error(error.message);

  return (
    <>
      <section className="flex flex-col gap-2 py-4">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">내 글</h1>
        <p className="text-muted-foreground">저장한 글을 최신 저장순으로 봅니다.</p>
      </section>

      {data.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FileTextIcon />
            </EmptyMedia>
            <EmptyTitle>저장한 글이 없습니다</EmptyTitle>
            <EmptyDescription>
              페이지를 변환한 뒤 저장을 누르면 여기에 모입니다.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Link href="/" className={buttonVariants({ variant: "outline", size: "sm" })}>
              변환하러 가기
            </Link>
          </EmptyContent>
        </Empty>
      ) : (
        <ul className="flex flex-col gap-3" aria-label="저장한 글">
          {data.map((a) => {
            const title = a.title || domainOf(a.url);
            return (
              <li key={a.id}>
                <Card className="flex-col items-start justify-between gap-3 px-6 py-4 sm:flex-row sm:items-center">
                  <Link href={`/articles/${a.id}`} className="flex min-w-0 flex-col gap-1 break-words">
                    <span className="font-medium break-words">{title}</span>
                    <span className="flex flex-wrap gap-x-2 text-sm text-muted-foreground">
                      <span>{domainOf(a.url)}</span>
                      <span aria-hidden>·</span>
                      <time dateTime={a.saved_at}>{formatSavedAt(a.saved_at)}</time>
                    </span>
                  </Link>
                  <DeleteArticle id={a.id} title={title} />
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
