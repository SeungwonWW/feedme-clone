"use client";

import {
  ArrowUpRightIcon,
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  PencilIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  composeExport,
  fileNameFor,
  planLlmOpen,
  PROMPT_PRESETS,
  type LlmService,
} from "@/lib/result-document";

export const CUSTOM = "__custom";

export interface ExportPanelProps {
  resultDocument: string;
  title: string;
  url: string;
  prompt: string | null;
  customText: string;
  onPromptChange: (prompt: string | null) => void;
  onCustomTextChange: (text: string) => void;
}

const SERVICE_NAMES: Record<LlmService, string> = {
  chatgpt: "ChatGPT",
  claude: "Claude",
};

export function ExportPanel({
  resultDocument,
  title,
  url,
  prompt,
  customText,
  onPromptChange,
  onCustomTextChange,
}: ExportPanelProps) {
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(copyTimer.current), []);

  const promptText = prompt === CUSTOM ? customText : (prompt ?? "");
  const exportText = () => composeExport(resultDocument, promptText);

  async function copy() {
    try {
      await navigator.clipboard.writeText(exportText());
    } catch {
      toast.error("복사하지 못했습니다", {
        description: "브라우저가 클립보드 접근을 막았습니다.",
      });
      return;
    }
    setCopied(true);
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(false), 1800);
  }

  function download() {
    const name = fileNameFor(title, url);
    const href = URL.createObjectURL(
      new Blob([exportText()], { type: "text/markdown;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = href;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(href);
    toast.success("다운로드했습니다", { description: name });
  }

  function openInLlm(service: LlmService) {
    const text = exportText();
    const plan = planLlmOpen(service, text);
    const name = SERVICE_NAMES[service];
    if (plan.mode === "prefill") {
      window.open(plan.url, "_blank", "noopener,noreferrer");
      toast.success(`${name}를 새 탭에서 열었습니다`, {
        description: "입력창에 프롬프트와 본문을 미리 채워 두었습니다.",
      });
      return;
    }
    // 클립보드 쓰기는 사용자 동작 안에서 먼저 시작하고, 새 탭은 바로 이어서 연다.
    // navigator.clipboard는 http 같은 보안 컨텍스트가 아니면 없을 수 있다.
    const written = (
      navigator.clipboard?.writeText(text) ??
      Promise.reject(new Error("clipboard unavailable"))
    );
    window.open(plan.url, "_blank", "noopener,noreferrer");
    written.then(
      () =>
        toast.info("글이 길어 클립보드에 복사했습니다", {
          description: `새 탭의 ${name} 입력창에 붙여넣어 주세요 (Ctrl+V).`,
          duration: 6000,
        }),
      () =>
        toast.error("클립보드에 복사하지 못했습니다", {
          description: "복사하기 버튼으로 직접 복사한 뒤 붙여넣어 주세요.",
          duration: 6000,
        }),
    );
  }

  return (
    <div className="flex flex-col gap-3" data-testid="export-panel">
      <p className="text-sm font-medium">
        프롬프트{" "}
        <span className="font-normal text-muted-foreground">
          · 선택하면 내보낼 때 본문 앞에 붙습니다
        </span>
      </p>
      <ToggleGroup
        aria-label="프롬프트"
        variant="outline"
        spacing={2}
        className="flex-wrap"
        value={prompt ? [prompt] : []}
        onValueChange={(values) => onPromptChange(values[0] ?? null)}
      >
        {PROMPT_PRESETS.map((p) => (
          <ToggleGroupItem key={p} value={p}>
            {p}
          </ToggleGroupItem>
        ))}
        <ToggleGroupItem value={CUSTOM}>
          <PencilIcon data-icon="inline-start" />
          직접 입력
        </ToggleGroupItem>
      </ToggleGroup>
      {prompt === CUSTOM && (
        <div className="flex flex-col gap-1.5">
          <Input
            autoFocus
            value={customText}
            onChange={(e) => onCustomTextChange(e.target.value)}
            placeholder="예: 핵심 주장 세 가지와 반론을 정리해줘"
            aria-label="직접 입력한 프롬프트"
          />
          <p className="text-xs text-muted-foreground">
            이번 한 번만 쓰고 저장하지 않습니다.
          </p>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={copy}>
          {copied ? (
            <CheckIcon data-icon="inline-start" />
          ) : (
            <CopyIcon data-icon="inline-start" />
          )}
          {copied ? "복사됨" : "복사하기"}
        </Button>
        <Button variant="outline" size="sm" onClick={download}>
          <DownloadIcon data-icon="inline-start" />
          .md 다운로드
        </Button>
        <span className="hidden grow sm:block" />
        {(["chatgpt", "claude"] as const).map((service) => (
          <Button key={service} size="sm" onClick={() => openInLlm(service)}>
            {SERVICE_NAMES[service]}로 열기
            <ArrowUpRightIcon data-icon="inline-end" />
          </Button>
        ))}
      </div>
    </div>
  );
}
