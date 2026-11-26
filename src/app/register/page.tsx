import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
import { RegisterForm } from "./RegisterForm";
import { Icon } from "@/components/Icon";
import { LANDING_URL, REGISTRATION_OPEN, WHATSAPP } from "@/lib/utils";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const sp = await searchParams;
  if (!REGISTRATION_OPEN) {
    return (
      <AuthShell title="Доступ по записи" subtitle="Аккаунт выдаётся после записи на курс — напишите нам, и мы всё подготовим.">
        <div className="space-y-3">
          <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer" className="btn w-full bg-emerald-600 py-3 shadow-emerald-600/20 hover:bg-emerald-700">
            <Icon name="message" className="h-4 w-4" /> Написать в WhatsApp
          </a>
          <a href={LANDING_URL} className="btn-secondary w-full py-3">О школе и курсах</a>
        </div>
        <p className="mt-6 text-center text-sm text-slate-500">
          Уже есть логин? <Link href="/login" className="font-semibold">Войти</Link>
        </p>
      </AuthShell>
    );
  }
  return (
    <AuthShell title="Создать аккаунт" subtitle="Регистрация для учеников — займёт минуту">
      <RegisterForm defaultCode={sp.code?.toUpperCase().slice(0, 6)} />
      <p className="mt-6 text-center text-sm text-slate-500">
        Уже есть аккаунт? <Link href="/login" className="font-semibold">Войти</Link>
      </p>
    </AuthShell>
  );
}
