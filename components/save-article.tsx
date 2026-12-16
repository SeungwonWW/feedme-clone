"use client";

import { BookmarkIcon, CheckIcon, CircleAlertIcon, Loader2Icon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { ERROR_MESSAGES } from "@/lib/errors";
import type { SaveInput } from "@/lib/saved-article";

type Status =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved" }
  | { kind: "error"; message: string };

/** 결과 화면의 저장 버튼. 로그인하지 않았으면 로그인 안내를 보인다. */
export function SaveArticle({ signedIn, article }: { signedIn: boolean; article: SaveInput }) {
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  if (!signedIn) {
    return (
      <p className="text-sm text-muted-foreground">
        <Link
          href="/auth/login"
          className="underline underline-offset-4 hover:text-foreground"
        >
          로그인
        </Link>
        하면 이 글을 저장해 두고 다시 볼 수 있습니다.
      </p>
    );
  }

  async function save() {
    setStatus({ kind: "saving" });
    try {
      const res = await fetch("/api/saved-articles", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: article.title,
          author: article.author,
          url: article.url,
          markdown: article.markdown,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        const e = body?.error ?? ERROR_MESSAGES.fetch_failed;
        setStatus({ kind: "error", message: `${e.title}. ${e.description}` });
        return;
      }
      setStatus({ kind: "saved" });
    } catch {
      setStatus({ kind: "error", message: "저장하지 못했습니다. 네트워크를 확인하고 다시 시도해 주세요." });
    }
  }

  if (status.kind === "saved") {
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className="inline-flex items-center gap-1.5 font-medium" role="status">
          <CheckIcon className="size-4" />
          저장했습니다
        </span>
        <Link
          href="/articles"
          className={buttonVariants({ variant: "link", size: "sm" })}
        >
          내 글 목록
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={save}
          disabled={status.kind === "saving"}
        >
          {status.kind === "saving" ? (
            <Loader2Icon data-icon="inline-start" className="animate-spin" />
          ) : (
            <BookmarkIcon data-icon="inline-start" />
          )}
          {status.kind === "error" ? "다시 시도" : "저장"}
        </Button>
      </div>
      {status.kind === "error" && (
        <p role="alert" className="flex items-start gap-1.5 text-sm text-destructive">
          <CircleAlertIcon className="mt-0.5 size-4 shrink-0" />
          {status.message}
        </p>
      )}
    </div>
  );
}
