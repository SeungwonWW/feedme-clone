import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { AuthNav } from "@/components/auth-nav";
import { ThemeProvider } from "@/components/theme-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { Toaster } from "@/components/ui/sonner";
import { cn } from "@/lib/utils";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Feedme",
  description: "웹 페이지 URL을 Markdown으로 바꿔 복사, 다운로드하거나 LLM에 넘깁니다.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      suppressHydrationWarning
      className={cn("h-full", "antialiased", geistMono.variable, "font-sans", inter.variable)}
    >
      <body className="min-h-full">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col gap-6 px-4 pb-16 sm:px-6">
            <header className="flex items-center justify-between py-4">
              <div className="flex items-center gap-2 font-semibold tracking-tight">
                <span className="grid size-7 place-items-center rounded-md bg-primary text-xs text-primary-foreground">
                  M↓
                </span>
                Feedme
              </div>
              <div className="flex items-center gap-1">
                <Suspense fallback={null}>
                  <AuthNav />
                </Suspense>
                <ThemeToggle />
              </div>
            </header>
            <main className="flex flex-col gap-6">{children}</main>
          </div>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
