import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * 결과 Markdown을 렌더링한다. react-markdown은 원본 HTML을 DOM으로 만들지 않고
 * (skipHtml로 아예 버린다), javascript: 같은 위험한 링크 주소도 걸러 낸다.
 */
export function MarkdownView({ markdown }: { markdown: string }) {
  return (
    <div className="markdown-view" data-testid="markdown-view">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        skipHtml
        components={{
          a: ({ node, ...props }) => {
            void node;
            return <a {...props} target="_blank" rel="noopener noreferrer" />;
          },
        }}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
