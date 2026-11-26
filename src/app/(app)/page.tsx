import Link from "next/link";
import { getSession } from "@/lib/auth";
import { formatDate, type Row } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { Flash } from "@/components/Flash";
import { Icon } from "@/components/Icon";
import { Avatar, EmptyState, RoleBadge, StatCard } from "@/components/ui";
import { StudentHome } from "./StudentHome";

function greeting() {
  const h = Number(new Date().toLocaleString("en-US", { timeZone: "Asia/Almaty", hour: "numeric", hour12: false }));
  if (h < 5) return "Доброй ночи";
  if (h < 12) return "Доброе утро";
  if (h < 18) return "Добрый день";
  return "Добрый вечер";
}

function firstName(full: string) {
  const parts = full.trim().split(/\s+/);
  return parts.length > 1 ? parts[1] : parts[0] || "";
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const sp = await searchParams;
  const { supabase, profile } = await getSession();
  const hello = `${greeting()}, ${firstName(profile.full_name) || "друг"}!`;

  // ---------------- Ученик ----------------
  if (profile.role === "student") {
    return <StudentHome supabase={supabase} profile={profile} hello={hello} flash={sp} />;
  }

  // ---------------- Учитель / админ ----------------
  const isAdmin = profile.role === "admin";
  const [{ data: classesData }, { data: pendingData }, newUsersRes, countsRes] = await Promise.all([
    supabase.from("classes").select("id, name, class_students(count)"),
    supabase
      .from("submissions")
      .select("id, assignment_id, submitted_at, student:profiles!submissions_student_id_fkey(full_name), assignments(title, classes(name))")
      .eq("status", "submitted")
      .order("submitted_at", { ascending: true })
      .limit(50),
    isAdmin
      ? supabase.from("profiles").select("id, full_name, role, created_at").order("created_at", { ascending: false }).limit(5)
      : Promise.resolve({ data: [] }),
    isAdmin
      ? supabase.from("profiles").select("role")
      : Promise.resolve({ data: [] }),
  ]);
  const classes = (classesData ?? []) as Row[];
  const pending = (pendingData ?? []) as Row[];
  const newUsers = (newUsersRes.data ?? []) as Row[];
  const roles = (countsRes.data ?? []) as Row[];
  const studentsInClasses = classes.reduce((n, c) => n + (c.class_students?.[0]?.count ?? 0), 0);

  return (
    <div className="space-y-6">
      <PageTop hello={hello} isAdmin={isAdmin} />
      <Flash error={sp.error} ok={sp.ok} />

      <div className={`grid grid-cols-2 gap-3 sm:gap-4 ${isAdmin ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
        <StatCard icon="layers" label={isAdmin ? "Классов" : "Мои классы"} value={classes.length} href="/classes" />
        <StatCard icon="users" label="Учеников в классах" value={studentsInClasses} tone="sky" />
        <StatCard icon="inbox" label="Ждут проверки" value={pending.length} tone="amber" />
        {isAdmin && (
          <StatCard icon="userPlus" label="Учителей" value={roles.filter((r) => r.role === "teacher").length} tone="emerald" href="/admin/users?role=teacher" />
        )}
      </div>

      <div className={`grid gap-6 ${isAdmin ? "lg:grid-cols-[1.5fr_1fr]" : ""}`}>
        <section className="card-flat overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2>Работы на проверку</h2>
            {pending.length > 0 && <span className="badge bg-amber-100 text-amber-800">{pending.length}</span>}
          </div>
          {pending.length === 0 ? (
            <EmptyState icon="check" title="Новых работ нет" text="Когда ученики сдадут задания, они появятся здесь." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {pending.map((s) => (
                <li key={s.id}>
                  <Link href={`/assignments/${s.assignment_id}`} className="flex items-center gap-3 px-5 py-3.5 text-slate-900 no-underline transition hover:bg-slate-50">
                    <Avatar name={s.student?.full_name ?? ""} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{s.student?.full_name}</div>
                      <div className="truncate text-xs text-slate-500">
                        {s.assignments?.title} · {s.assignments?.classes?.name}
                      </div>
                    </div>
                    <span className="hidden text-xs text-slate-400 sm:block">{formatDate(s.submitted_at)}</span>
                    <Icon name="chevron" className="h-4 w-4 text-slate-300" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {isAdmin && (
          <section className="card-flat overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2>Новые пользователи</h2>
              <Link href="/admin/users" className="text-sm font-medium">Все</Link>
            </div>
            {newUsers.length === 0 ? (
              <EmptyState icon="users" title="Пока никого" />
            ) : (
              <ul className="divide-y divide-slate-100">
                {newUsers.map((u) => (
                  <li key={u.id} className="flex items-center gap-3 px-5 py-3">
                    <Avatar name={u.full_name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{u.full_name || "Без имени"}</div>
                      <div className="text-xs text-slate-400">{formatDate(u.created_at)}</div>
                    </div>
                    <RoleBadge role={u.role} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

function PageTop({ hello, isAdmin }: { hello: string; isAdmin: boolean }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1>{hello}</h1>
        <p className="mt-1 text-slate-500">{isAdmin ? "Панель администратора" : "Ваши классы и работы учеников"}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href="/classes" className="btn-secondary"><Icon name="layers" className="h-4 w-4" />Классы</Link>
        {isAdmin && <Link href="/admin/access" className="btn"><Icon name="key" className="h-4 w-4" />Выдать доступ</Link>}
      </div>
    </div>
  );
}
