"use server";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { generatePassword, isValidLogin, loginFromName, loginToEmail } from "@/lib/utils";

export type GrantState = {
  error?: string;
  created?: { name: string; login: string; password: string; phone: string; classes: string[] };
} | null;

export async function grantAccess(_prev: GrantState, fd: FormData): Promise<GrantState> {
  await requireRole("admin");
  const fullName = String(fd.get("full_name") ?? "").trim();
  const phone = String(fd.get("phone") ?? "").replace(/\D/g, "");
  let login = String(fd.get("login") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "").trim() || generatePassword();
  const role = String(fd.get("role") ?? "student") === "teacher" ? "teacher" : "student";
  const classIds = fd.getAll("class_id").map(String).filter(Boolean);

  if (fullName.length < 2) return { error: "Укажите имя и фамилию" };
  if (login && !isValidLogin(login)) return { error: "Логин: латинские буквы, цифры, точка или дефис (3–32 символа)" };
  if (password.length < 6) return { error: "Пароль — минимум 6 символов" };

  const admin = createAdminClient();
  const auto = !login;
  if (auto) login = loginFromName(fullName);

  let userId: string | null = null;
  for (let attempt = 0; attempt < 5 && !userId; attempt++) {
    const tryLogin = auto && attempt > 0 ? `${login}${Math.floor(10 + Math.random() * 90)}` : login;
    const { data, error } = await admin.auth.admin.createUser({
      email: loginToEmail(tryLogin),
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName, phone },
      app_metadata: { role },
    });
    if (data?.user) {
      userId = data.user.id;
      login = tryLogin;
    } else if (!/already|exists|registered/i.test(error?.message ?? "")) {
      return { error: "Не удалось создать аккаунт: " + (error?.message ?? "ошибка") };
    } else if (!auto) {
      return { error: "Этот логин уже занят — укажите другой или оставьте поле пустым" };
    }
  }
  if (!userId) return { error: "Не удалось подобрать свободный логин, укажите его вручную" };

  await admin.from("profiles").update({ role, full_name: fullName }).eq("id", userId);

  let classNames: string[] = [];
  if (classIds.length) {
    if (role === "student") {
      await admin.from("class_students").upsert(classIds.map((class_id) => ({ class_id, student_id: userId })), { ignoreDuplicates: true });
    }
    const { data } = await admin.from("classes").select("name").in("id", classIds);
    classNames = (data ?? []).map((c) => c.name);
  }

  revalidatePath("/admin/users");
  return { created: { name: fullName, login, password, phone, classes: classNames } };
}
