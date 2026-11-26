/** Направления школы — как на лендинге Шаңырақ Code. */
export type DirectionKey = "code" | "math" | "games" | "other";

export const DIRECTIONS: Record<
  Exclude<DirectionKey, "other">,
  { title: string; short: string; learn: string[]; icon: string; gradient: string; accent: string; soft: string }
> = {
  code: {
    title: "Программирование и ИИ",
    short: "Научится делать сайты и правильно пользоваться ИИ.",
    learn: ["Программировать с нуля", "Делать сайты с анимацией и 3D", "Грамотно пользоваться ИИ"],
    icon: "code",
    gradient: "from-[#123a6b] via-[#16508a] to-[#3cc6dc]",
    accent: "text-sky",
    soft: "bg-sky/15 text-sky",
  },
  math: {
    title: "Математика",
    short: "Поймёт школьную математику через графики и задачи, без зубрёжки.",
    learn: ["Разбираться в алгебре и графиках", "Решать задачи по геометрии и на логику", "Готовиться к контрольным и олимпиадам"],
    icon: "sigma",
    gradient: "from-[#5a3d0c] via-[#a8741a] to-[#e8b64a]",
    accent: "text-gold",
    soft: "bg-gold/15 text-gold",
  },
  games: {
    title: "Создание игр",
    short: "Научится делать 3D-модели и свои игры: от идеи до запуска.",
    learn: ["Моделировать в Blender", "Делать игры в Roblox Studio", "Создавать игры на Godot"],
    icon: "gamepad",
    gradient: "from-[#5c1d14] via-[#b8432e] to-[#e65f43]",
    accent: "text-felt",
    soft: "bg-felt/15 text-felt",
  },
};

export const DIRECTION_OPTIONS: { value: DirectionKey; label: string }[] = [
  { value: "code", label: "Программирование и ИИ" },
  { value: "math", label: "Математика" },
  { value: "games", label: "Создание игр" },
  { value: "other", label: "Другое" },
];

export function directionOf(key: string | null | undefined) {
  return key && key in DIRECTIONS ? DIRECTIONS[key as Exclude<DirectionKey, "other">] : null;
}
