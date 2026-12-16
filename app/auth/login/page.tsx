import { Suspense } from "react";

import { LoginForm } from "@/components/login-form";

export const metadata = { title: "로그인 | Feedme" };

export default function Page() {
  return (
    <div className="mx-auto w-full max-w-sm py-8">
      <Suspense>
        <LoginForm />
      </Suspense>
    </div>
  );
}
