"use server";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { getSession } from "@/lib/auth";

export async function changePassword(_prev: { error?: string; ok?: string } | null, fd: FormData) {
  const { supabase, user } = await getSession();
  const current = String(fd.get("current") ?? "");
  const next = String(fd.get("next") ?? "");
  const repeat = String(fd.get("repeat") ?? "");
  if (next.length < 6) return { error: "Новый пароль — минимум 6 символов" };
  if (next !== repeat) return { error: "Новые пароли не совпадают" };
  if (next === current) return { error: "Новый пароль совпадает со старым" };

  // Проверяем текущий пароль отдельным клиентом, не трогая сессию
  const check = createPlainClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error: wrong } = await check.auth.signInWithPassword({ email: user.email!, password: current });
  if (wrong) return { error: "Текущий пароль указан неверно" };
  await check.auth.signOut();

  const { error } = await supabase.auth.updateUser({ password: next });
  if (error) return { error: "Не удалось сменить пароль: " + error.message };
  return { ok: "Пароль изменён" };
}
