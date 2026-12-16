import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { DeleteArticle } from "@/components/delete-article";
import { SavedArticleView } from "@/components/saved-article-view";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { domainOf } from "@/lib/result-document";
import { formatSavedAt, isArticleId } from "@/lib/saved-article";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "저장한 글 | Feedme" };

export default async function ArticlePage({ params }: PageProps<"/articles/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect(`/auth/login?next=${encodeURIComponent(`/articles/${id}`)}`);
  if (!isArticleId(id)) notFound();

  // RLS가 소유자만 읽게 하므로 남의 글은 행이 없어 404와 같은 화면이 된다.
  const { data: a, error } = await supabase
    .from("saved_articles")
    .select("id, title, author, url, markdown, saved_at")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!a) notFound();

  const title = a.title || domainOf(a.url);
  return (
    <>
      <Link
        href="/articles"
        className={buttonVariants({ variant: "ghost", size: "sm", className: "self-start" })}
      >
        <ArrowLeftIcon data-icon="inline-start" />내 글 목록
      </Link>
      <Card className="gap-0 py-0">
        <CardHeader className="gap-2 p-6">
          <CardTitle className="font-heading text-xl leading-snug font-semibold">
            <h1>{title}</h1>
          </CardTitle>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
            {a.author && (
              <>
                <span>{a.author}</span>
                <span aria-hidden>·</span>
              </>
            )}
            <a
              href={a.url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 hover:text-foreground"
            >
              {domainOf(a.url)}
            </a>
            <Badge variant="secondary">
              <time dateTime={a.saved_at}>{formatSavedAt(a.saved_at)} 저장</time>
            </Badge>
          </div>
          <div className="-ml-2.5">
            <DeleteArticle id={a.id} title={title} redirectTo="/articles" />
          </div>
        </CardHeader>
        <SavedArticleView
          title={a.title}
          author={a.author}
          url={a.url}
          markdown={a.markdown}
        />
      </Card>
    </>
  );
}
