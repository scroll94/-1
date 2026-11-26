"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { grantAccess, type GrantState } from "./actions";
import { Icon } from "@/components/Icon";
import { FormError } from "@/components/AuthShell";

export function GrantForm({ classes, siteName }: { classes: { id: string; name: string }[]; siteName: string }) {
  const [state, action, pending] = useActionState<GrantState, FormData>(grantAccess, null);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => setOrigin(window.location.origin), []);

  const c = state?.created;
  if (c) {
    const message = [
      `Сәлем, ${c.name.split(" ").slice(-1)[0]}! Доступ к «${siteName}» открыт 🎉`,
      ``,
      `Сайт: ${origin}/login`,
      `Логин: ${c.login}`,
      `Пароль: ${c.password}`,
      ``,
      `Пароль можно сменить в разделе «Профиль».`,
    ].join("\n");
    const wa = `https://wa.me/${c.phone}?text=${encodeURIComponent(message)}`;
    return (
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-600"><Icon name="check" /></span>
          <div>
            <div className="font-semibold">Доступ выдан: {c.name}</div>
            {c.classes.length > 0 && <div className="muted">Курсы: {c.classes.join(", ")}</div>}
          </div>
        </div>
        <div className="space-y-2 rounded-2xl bg-slate-900 p-5 font-mono text-sm text-slate-100">
          <div><span className="text-slate-400">Логин:  </span><b className="text-lg">{c.login}</b></div>
          <div><span className="text-slate-400">Пароль: </span><b className="text-lg">{c.password}</b></div>
        </div>
        <p className="hint">Сохраните или отправьте данные сейчас — пароль больше нигде не показывается (его можно только сменить).</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <a href={wa} target="_blank" rel="noopener noreferrer" className="btn bg-emerald-600 shadow-emerald-600/20 hover:bg-emerald-700">
            <Icon name="message" className="h-4 w-4" /> Отправить в WhatsApp
          </a>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => navigator.clipboard.writeText(message).then(() => setCopied(true))}
          >
            <Icon name={copied ? "check" : "link"} className="h-4 w-4" /> {copied ? "Скопировано" : "Скопировать сообщение"}
          </button>
          <a href="/admin/access" className="btn-ghost">Выдать ещё</a>
        </div>
      </div>
    );
  }

  return (
    <form ref={formRef} action={action} className="space-y-5">
      <FormError message={state?.error} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Имя и фамилия ученика</label>
          <input name="full_name" className="input" required placeholder="Сундетов Арстан" />
        </div>
        <div>
          <label className="label">WhatsApp (необязательно)</label>
          <div className="relative">
            <Icon name="phone" className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input name="phone" type="tel" inputMode="tel" className="input pl-9" placeholder="+7 705 000 00 00" />
          </div>
          <p className="hint">Чтобы отправить логин и пароль одной кнопкой.</p>
        </div>
        <div>
          <label className="label">Логин</label>
          <input name="login" className="input" autoCapitalize="none" placeholder="придумается сам из имени" />
        </div>
        <div>
          <label className="label">Пароль</label>
          <input name="password" className="input" placeholder="сгенерируется сам" />
        </div>
      </div>

      <div>
        <label className="label">Доступ к курсам</label>
        {classes.length === 0 ? (
          <p className="muted">Сначала создайте курс-группу в разделе «Курсы и группы».</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {classes.map((cl) => (
              <label key={cl.id} className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-medium has-[:checked]:border-indigo-400 has-[:checked]:bg-indigo-50">
                <input type="checkbox" name="class_id" value={cl.id} className="h-4 w-4 accent-indigo-600" />
                {cl.name}
              </label>
            ))}
          </div>
        )}
      </div>

      <details className="text-sm">
        <summary className="cursor-pointer font-medium text-slate-600">Это учитель?</summary>
        <label className="mt-2 flex items-center gap-2">
          <input type="checkbox" name="role" value="teacher" className="h-4 w-4 accent-indigo-600" /> Создать как учителя
        </label>
      </details>

      <button className="btn w-full py-3 sm:w-auto" disabled={pending}>
        <Icon name="key" className="h-4 w-4" /> {pending ? "Создаём…" : "Выдать доступ"}
      </button>
    </form>
  );
}
