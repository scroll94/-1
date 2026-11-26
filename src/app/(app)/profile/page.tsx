import { getSession } from "@/lib/auth";
import { Avatar, PageHeader, RoleBadge } from "@/components/ui";
import { emailToLogin } from "@/lib/utils";
import { PasswordForm } from "./PasswordForm";

export default async function ProfilePage() {
  const { profile } = await getSession();
  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader title="Профиль" />
      <section className="card flex items-center gap-4">
        <Avatar name={profile.full_name} size="lg" />
        <div className="min-w-0">
          <div className="truncate text-lg font-semibold">{profile.full_name || "Без имени"}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-slate-500">
            <span>Логин: <b className="font-mono text-slate-700">{emailToLogin(profile.email)}</b></span>
            <RoleBadge role={profile.role} />
          </div>
        </div>
      </section>
      <section className="card">
        <h2 className="mb-4">Сменить пароль</h2>
        <PasswordForm />
      </section>
    </div>
  );
}
