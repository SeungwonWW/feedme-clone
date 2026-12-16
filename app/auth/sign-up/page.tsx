import { Suspense } from "react";

import { SignUpForm } from "@/components/sign-up-form";

export const metadata = { title: "회원가입 | Feedme" };

export default function Page() {
  return (
    <div className="mx-auto w-full max-w-sm py-8">
      <Suspense>
        <SignUpForm />
      </Suspense>
    </div>
  );
}
