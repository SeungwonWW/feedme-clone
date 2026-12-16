"use client";

import {
  ArrowRightIcon,
  CircleAlertIcon,
  FileTextIcon,
  Link2Icon,
  Loader2Icon,
  XIcon,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";

import { ExportPanel } from "@/components/export-panel";
import { MarkdownView } from "@/components/markdown-view";
import { SaveArticle } from "@/components/save-article";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { ConvertError, ERROR_MESSAGES } from "@/lib/errors";
import { buildResultDocument, domainOf } from "@/lib/result-document";
import { parseTargetUrl } from "@/lib/target-url";

interface Converted {
  title: string;
  author: string;
  url: string;
  markdown: string;
}
interface Problem {
  title: string;
  description: string;
}

const EXAMPLE_URL = "https://stephango.com/file-over-app";

export function Converter({ signedIn = false }: { signedIn?: boolean }) {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Converted | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [prompt, setPrompt] = useState<string | null>(null);
  const [customText, setCustomText] = useState("");
  const inFlight = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const resultDocument = useMemo(
    () => (result ? buildResultDocument(result) : ""),
    [result],
  );

  function resetOutput() {
    setProblem(null);
    setResult(null);
    setPrompt(null);
    setCustomText("");
  }

  async function convert(raw: string) {
    if (inFlight.current) return;
    try {
      parseTargetUrl(raw);
    } catch (err) {
      const code = err instanceof ConvertError ? err.code : "invalid_url";
      const m = ERROR_MESSAGES[code];
      setFieldError(`${m.title}. ${m.description}`);
      resetOutput();
      return;
    }
    const controller = new AbortController();
    inFlight.current = controller;
    setFieldError(null);
    resetOutput();
    setLoading(true);
    try {
      const res = await fetch("/api/convert", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: raw.trim() }),
        signal: controller.signal,
      });
      const body = await res.json();
      if (!res.ok) {
        setProblem(body.error ?? ERROR_MESSAGES.fetch_failed);
      } else {
        setResult(body);
      }
    } catch {
      if (!controller.signal.aborted) setProblem(ERROR_MESSAGES.fetch_failed);
    } finally {
      if (inFlight.current === controller) {
        inFlight.current = null;
        setLoading(false);
      }
    }
  }

  function clearAll() {
    inFlight.current?.abort();
    inFlight.current = null;
    setLoading(false);
    setUrl("");
    setFieldError(null);
    resetOutput();
    inputRef.current?.focus();
  }

  const showClear = url !== "" || result !== null || loading || problem !== null;
  const empty = !loading && !result && !problem;

  return (
    <div className="flex flex-col gap-6">
      <form
        noValidate
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void convert(url);
        }}
      >
        <div className="flex flex-col gap-2 sm:flex-row">
          <InputGroup className="h-10" data-disabled={loading || undefined}>
            <InputGroupAddon>
              <Link2Icon />
            </InputGroupAddon>
            <InputGroupInput
              ref={inputRef}
              type="url"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              placeholder="https://example.com/article"
              aria-label="변환할 페이지 URL"
              aria-invalid={fieldError ? true : undefined}
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setFieldError(null);
              }}
            />
            {showClear && (
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  size="icon-xs"
                  aria-label="지우기"
                  title="지우기"
                  onClick={clearAll}
                >
                  <XIcon />
                </InputGroupButton>
              </InputGroupAddon>
            )}
          </InputGroup>
          <Button type="submit" size="lg" disabled={loading}>
            {loading ? (
              <Loader2Icon data-icon="inline-start" className="animate-spin" />
            ) : (
              <ArrowRightIcon data-icon="inline-start" />
            )}
            {loading ? "변환 중…" : "변환"}
          </Button>
        </div>
        {fieldError && (
          <p role="alert" className="text-sm text-destructive">
            {fieldError}
          </p>
        )}
      </form>

      {problem && (
        <Alert variant="destructive" role="alert">
          <CircleAlertIcon />
          <AlertTitle>{problem.title}</AlertTitle>
          <AlertDescription>{problem.description}</AlertDescription>
        </Alert>
      )}

      {empty && (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FileTextIcon />
            </EmptyMedia>
            <EmptyTitle>아직 변환한 페이지가 없습니다</EmptyTitle>
            <EmptyDescription>
              기사, 블로그 글, 문서 페이지의 URL을 붙여넣고 변환을 누르세요.
              아래 예시로 먼저 써 볼 수도 있습니다.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setUrl(EXAMPLE_URL);
                void convert(EXAMPLE_URL);
              }}
            >
              {domainOf(EXAMPLE_URL)}/file-over-app
            </Button>
          </EmptyContent>
        </Empty>
      )}

      {loading && (
        <Card aria-busy="true" aria-label="변환 중" className="gap-0 py-0">
          <div className="flex flex-col gap-3 p-6">
            <Skeleton className="h-7 w-3/4" />
            <Skeleton className="h-4 w-2/5" />
          </div>
          <Separator />
          <div className="flex flex-col gap-3 p-6">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-[94%]" />
            <Skeleton className="h-4 w-[97%]" />
            <Skeleton className="h-4 w-3/5" />
          </div>
        </Card>
      )}

      {result && (
        <Card className="gap-0 py-0" data-testid="result-card">
          <CardHeader className="gap-2 p-6">
            <CardTitle className="font-heading text-xl leading-snug font-semibold">
              <h2>{result.title || domainOf(result.url)}</h2>
            </CardTitle>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
              {result.author && (
                <>
                  <span data-testid="result-author">{result.author}</span>
                  <span aria-hidden>·</span>
                </>
              )}
              <a
                href={result.url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4 hover:text-foreground"
              >
                {domainOf(result.url)}
              </a>
              <Badge variant="secondary">
                {resultDocument.length.toLocaleString("ko-KR")}자
              </Badge>
            </div>
            <SaveArticle signedIn={signedIn} article={result} />
          </CardHeader>
          <Separator />
          <div className="p-6">
            <ExportPanel
              resultDocument={resultDocument}
              title={result.title}
              url={result.url}
              prompt={prompt}
              customText={customText}
              onPromptChange={setPrompt}
              onCustomTextChange={setCustomText}
            />
          </div>
          <Separator />
          <div className="p-6">
            <MarkdownView markdown={result.markdown} />
          </div>
        </Card>
      )}
    </div>
  );
}

