import { Converter } from "@/components/converter";

export default function Home() {
  return (
    <>
      <section className="flex flex-col gap-2 py-4">
        <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
          웹 페이지를 Markdown으로 바꿔 LLM에 바로 넘기세요
        </h1>
        <p className="text-muted-foreground">
          URL을 붙여넣으면 광고와 메뉴를 걷어 낸 본문만 Markdown으로 정리합니다.
        </p>
      </section>
      <Converter />
    </>
  );
}
