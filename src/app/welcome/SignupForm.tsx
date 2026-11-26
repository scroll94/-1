"use client";
import { useState } from "react";
import { Icon } from "@/components/Icon";

export function SignupForm({ whatsapp, directions }: { whatsapp: string; directions: string[] }) {
  const [sent, setSent] = useState<string | null>(null);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const text = [
      `Сәлем! Меня зовут ${String(fd.get("name")).trim()}, мне ${fd.get("age")} лет.`,
      `Хочу на бесплатный пробный урок в Шаңырақ Code.`,
      `Направление: ${fd.get("dir")}.`,
    ].join("\n");
    const url = `https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`;
    setSent(url);
    window.open(url, "_blank", "noopener");
  }

  if (sent) {
    return (
      <div className="text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#7fe3ad]/15 text-[#7fe3ad]"><Icon name="check" className="h-7 w-7" /></span>
        <div className="font-display mt-4 text-xl font-bold text-milk">Заявка готова</div>
        <p className="mt-2 text-slate-300">Отправьте сообщение в WhatsApp — мы ответим и подберём время.</p>
        <a href={sent} target="_blank" rel="noopener noreferrer" className="lp-btn lp-btn-gold mt-5">Открыть WhatsApp</a>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label className="lp-label" htmlFor="su-name">Имя</label>
        <input id="su-name" name="name" required minLength={2} className="lp-input" placeholder="Как тебя зовут" autoComplete="given-name" />
      </div>
      <div className="grid grid-cols-[110px_1fr] gap-3">
        <div>
          <label className="lp-label" htmlFor="su-age">Возраст</label>
          <select id="su-age" name="age" required className="lp-input" defaultValue="">
            <option value="" disabled>—</option>
            {[14, 15, 16, 17, 18].map((a) => <option key={a}>{a}</option>)}
          </select>
        </div>
        <div>
          <label className="lp-label" htmlFor="su-dir">Направление</label>
          <select id="su-dir" name="dir" className="lp-input" defaultValue="Помогите выбрать">
            <option>Помогите выбрать</option>
            {directions.map((d) => <option key={d}>{d}</option>)}
          </select>
        </div>
      </div>
      <label className="flex items-start gap-3 text-sm text-slate-300">
        <input type="checkbox" required className="mt-0.5 h-5 w-5 shrink-0 accent-[#e8b64a]" />
        <span>Согласен(на) на обработку персональных данных и с <a href="/legal.html#privacy" target="_blank" className="text-gold underline">политикой конфиденциальности</a></span>
      </label>
      <button className="lp-btn lp-btn-gold w-full">
        <Icon name="message" className="h-4 w-4" /> Отправить заявку в WhatsApp
      </button>
      <p className="text-xs text-slate-400">Если тебе меньше 18 лет, заполни заявку вместе с родителем: согласие на обработку данных даёт он.</p>
    </form>
  );
}
