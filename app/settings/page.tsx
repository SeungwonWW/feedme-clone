import { redirect } from "next/navigation";

import { ProfileForm } from "@/components/profile-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "설정 | Feedme" };

export default async function SettingsPage() {
  const supabase = await createClient();

  // 서버가 검증한 신원으로만 판단한다. 클라이언트 상태는 믿지 않는다.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect("/auth/login?next=%2Fsettings");

  const { data: profile } = await supabase
    .from("profiles")
    .select("email, display_name")
    .eq("id", claims.sub)
    .single();

  return (
    <div className="mx-auto w-full max-w-sm py-8">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-medium tracking-normal">설정</CardTitle>
          <CardDescription>내 프로필을 확인하고 표시 이름을 바꿉니다.</CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm
            userId={claims.sub}
            email={profile?.email ?? claims.email ?? ""}
            initialDisplayName={profile?.display_name ?? ""}
          />
        </CardContent>
      </Card>
    </div>
  );
}
