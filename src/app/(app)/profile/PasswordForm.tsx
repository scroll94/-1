"use client";
import { useActionState } from "react";
import { changePassword } from "./actions";
import { Flash } from "@/components/Flash";

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, null);
  return (
    <form action={action} className="space-y-4" key={state?.ok}>
      <Flash error={state?.error} ok={state?.ok} />
      <div>
        <label className="label">Текущий пароль</label>
        <input name="current" type="password" className="input" autoComplete="current-password" required />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Новый пароль</label>
          <input name="next" type="password" minLength={6} className="input" autoComplete="new-password" required />
        </div>
        <div>
          <label className="label">Повторите новый</label>
          <input name="repeat" type="password" minLength={6} className="input" autoComplete="new-password" required />
        </div>
      </div>
      <button className="btn" disabled={pending}>{pending ? "Сохраняем…" : "Сменить пароль"}</button>
    </form>
  );
}
