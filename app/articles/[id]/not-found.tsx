import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

export default function ArticleNotFound() {
  return (
    <div className="flex flex-col items-start gap-3 py-4">
      <h1 className="font-heading text-2xl font-semibold tracking-tight">글을 찾을 수 없습니다</h1>
      <p className="text-muted-foreground">삭제되었거나 내 글이 아닌 주소입니다.</p>
      <Link href="/articles" className={buttonVariants({ variant: "outline", size: "sm" })}>
        내 글 목록
      </Link>
    </div>
  );
}
