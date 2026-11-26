import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { SITE_NAME } from "@/lib/utils";
import { GrantForm } from "./GrantForm";

export default async function AccessPage() {
  const { supabase } = await requireRole("admin");
  const { data } = await supabase.from("classes").select("id, name").order("name");
  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Выдать доступ"
        subtitle="Ученик оплатил курс? Создайте аккаунт — логин и пароль придумаются сами, останется отправить их в WhatsApp."
      />
      <div className="card">
        <GrantForm classes={data ?? []} siteName={SITE_NAME} />
      </div>
    </div>
  );
}
