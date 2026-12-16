"use client";

import { useState } from "react";

import { ExportPanel } from "@/components/export-panel";
import { MarkdownView } from "@/components/markdown-view";
import { Separator } from "@/components/ui/separator";
import { buildResultDocument } from "@/lib/result-document";

/** 저장한 글의 내보내기와 본문. 결과 화면과 같은 구성을 쓴다. */
export function SavedArticleView({
  title,
  author,
  url,
  markdown,
}: {
  title: string;
  author: string;
  url: string;
  markdown: string;
}) {
  const [prompt, setPrompt] = useState<string | null>(null);
  const [customText, setCustomText] = useState("");

  return (
    <>
      <Separator />
      <div className="p-6">
        <ExportPanel
          resultDocument={buildResultDocument({ title, author, url, markdown })}
          title={title}
          url={url}
          prompt={prompt}
          customText={customText}
          onPromptChange={setPrompt}
          onCustomTextChange={setCustomText}
        />
      </div>
      <Separator />
      <div className="p-6">
        <MarkdownView markdown={markdown} />
      </div>
    </>
  );
}
