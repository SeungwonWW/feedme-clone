"use client";

import { Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

/** 확인 뒤 저장한 글을 지운다. 되돌릴 수 없다. */
export function DeleteArticle({
  id,
  title,
  redirectTo,
}: {
  id: string;
  title: string;
  /** 지운 뒤 이동할 곳. 비우면 현재 화면을 새로 불러온다. */
  redirectTo?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function remove() {
    setBusy(true);
    try {
      const res = await fetch(`/api/saved-articles/${id}`, { method: "DELETE" });
      // 이미 지워진 글(404)도 목적은 이루어진 것이므로 목록에서 치운다.
      if (!res.ok && res.status !== 404) throw new Error(String(res.status));
      setOpen(false);
      if (redirectTo) router.replace(redirectTo);
      router.refresh();
    } catch {
      toast.error("삭제하지 못했습니다", { description: "잠시 뒤 다시 시도해 주세요." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={
          <Button variant="ghost" size="sm" aria-label={`${title} 삭제`}>
            <Trash2Icon data-icon="inline-start" />
            삭제
          </Button>
        }
      />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>이 글을 삭제할까요?</AlertDialogTitle>
          <AlertDialogDescription>
            “{title}”을 내 글 목록에서 지웁니다. 삭제하면 되돌릴 수 없습니다.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>취소</AlertDialogCancel>
          <Button variant="destructive" onClick={remove} disabled={busy}>
            {busy ? "삭제하는 중…" : "삭제"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
