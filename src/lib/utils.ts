export const ROLE_LABELS = { admin: "Администратор", teacher: "Учитель", student: "Ученик" } as const;

export const STATUS_LABELS: Record<string, string> = {
  submitted: "На проверке",
  graded: "Оценено",
  returned: "На доработку",
};

/** Логин без «@» превращаем во внутренний email, чтобы ученикам не нужна была почта. */
export function loginToEmail(login: string) {
  const v = login.trim().toLowerCase();
  return v.includes("@") ? v : `${v}@school.local`;
}

export function emailToLogin(email: string | null) {
  if (!email) return "";
  return email.endsWith("@school.local") ? email.replace("@school.local", "") : email;
}

export function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleString("ru-RU", {
    timeZone: "Asia/Almaty",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function youtubeEmbed(url: string) {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  return m ? `https://www.youtube.com/embed/${m[1]}` : null;
}

export function fileExt(name: string) {
  const m = name.match(/\.([a-zA-Z0-9]{1,8})$/);
  return m ? m[1].toLowerCase() : "bin";
}

export function withMsg(path: string, kind: "error" | "ok", text: string) {
  const sep = path.includes("?") ? "&" : "?";
  return `${path}${sep}${kind}=${encodeURIComponent(text)}`;
}

/** Строка из Supabase без сгенерированных типов. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = any;

export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || "Онлайн-школа";

/** Логин: латиница, цифры, точка, дефис, подчёркивание — или email. */
export function isValidLogin(v: string) {
  const s = v.trim().toLowerCase();
  return /^[a-z0-9._-]{3,32}$/.test(s) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

export const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP || "77055823688";
export const LANDING_URL = process.env.NEXT_PUBLIC_LANDING_URL || "https://scroll94.github.io/Shanyrak-Academy/";
export const REGISTRATION_OPEN = process.env.NEXT_PUBLIC_ALLOW_REGISTRATION === "true";

const TRANSLIT: Record<string, string> = {
  а: "a", ә: "a", б: "b", в: "v", г: "g", ғ: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "i", і: "i",
  к: "k", қ: "k", л: "l", м: "m", н: "n", ң: "n", о: "o", ө: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ұ: "u",
  ү: "u", ф: "f", х: "h", һ: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sh", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
};

/** «Сундетов Арстан» → «arstan.s» (имя + первая буква фамилии). */
export function loginFromName(fullName: string) {
  const tr = (w: string) => [...w.toLowerCase()].map((c) => TRANSLIT[c] ?? c).join("").replace(/[^a-z0-9]/g, "");
  const words = fullName.trim().split(/\s+/).map(tr).filter(Boolean);
  if (!words.length) return "student";
  const [a, b] = words.length > 1 ? [words[1], words[0]] : [words[0], ""];
  return (b ? `${a}.${b[0]}` : a).slice(0, 24) || "student";
}

/** Пароль без похожих символов (0/O, 1/l). */
export function generatePassword(length = 8) {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => chars[b % chars.length]).join("");
}
