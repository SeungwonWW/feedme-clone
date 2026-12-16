import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Fluid compute에서는 전역에 두지 않고 함수 안에서 매번 새로 만든다.
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Server Component에서 호출되면 쿠키를 쓸 수 없다.
            // proxy가 세션을 갱신하므로 무시해도 된다.
          }
        },
      },
    },
  );
}
