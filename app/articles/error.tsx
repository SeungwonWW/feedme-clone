"use client";

import { CircleAlertIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export default function ArticlesError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <Alert variant="destructive" role="alert">
        <CircleAlertIcon />
        <AlertTitle>저장한 글을 불러오지 못했습니다</AlertTitle>
        <AlertDescription>잠시 뒤 다시 시도해 주세요.</AlertDescription>
      </Alert>
      <Button variant="outline" size="sm" onClick={() => retry()}>
        다시 시도
      </Button>
    </div>
  );
}
