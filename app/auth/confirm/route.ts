import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { safeNext, siteUrl } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

// Where links in emails land. Supabase sends `code` by default, or
// `token_hash` if the email template is set up that way.
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const code = q.get("code");
  const token_hash = q.get("token_hash");
  const supabase = await createClient();
  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : token_hash
      ? await supabase.auth.verifyOtp({ type: (q.get("type") ?? "email") as EmailOtpType, token_hash })
      : { error: true };
  return NextResponse.redirect(siteUrl() + (error ? "/login?link=used" : safeNext(q.get("next"))));
}
