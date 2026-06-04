"use server";

import { encodedRedirect } from "@/lib/utils";
import { getSiteOrigin } from "@/lib/site-url";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export async function signIn(formData: FormData) {
  if (!hasSupabaseEnv()) {
    return encodedRedirect("error", "/login", "請先設定 Supabase 環境變數。");
  }

  const email = formData.get("email")?.toString().trim() ?? "";
  const password = formData.get("password")?.toString() ?? "";
  const next = formData.get("next")?.toString() || "/";

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return encodedRedirect("error", "/login", "登入失敗，請檢查帳號密碼。");
  }

  return encodedRedirect("success", next, "登入成功。");
}

export async function signUp(formData: FormData) {
  if (!hasSupabaseEnv()) {
    return encodedRedirect("error", "/login", "請先設定 Supabase 環境變數。");
  }

  const email = formData.get("email")?.toString().trim() ?? "";
  const password = formData.get("password")?.toString() ?? "";

  const supabase = await createClient();
  const origin = await getSiteOrigin();

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${origin}/auth/callback`
    }
  });

  if (error) {
    return encodedRedirect("error", "/login", "註冊失敗，請稍後再試。");
  }

  return encodedRedirect("success", "/login", "註冊成功，請到信箱完成驗證。");
}

export async function signOut() {
  if (!hasSupabaseEnv()) {
    return encodedRedirect("success", "/login", "目前尚未設定 Supabase，已返回登入頁。");
  }

  const supabase = await createClient();
  await supabase.auth.signOut();
  return encodedRedirect("success", "/login", "已登出。");
}
