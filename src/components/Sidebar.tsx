"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";

type NavLink = { href: string; label: string; icon: string };

export function Sidebar({
  siteName,
  links,
  userName,
  roleLabel,
  logout,
}: {
  siteName: string;
  links: NavLink[];
  userName: string;
  roleLabel: string;
  logout: () => Promise<void>;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const initials = userName.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";

  const brand = (
    <Link href="/" className="flex items-center gap-2.5 text-white no-underline hover:text-white">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold text-night shadow-sm shadow-gold/30">
        <Icon name="school" className="h-5 w-5" />
      </span>
      <span className="font-display truncate text-[15px] font-bold tracking-tight">{siteName}</span>
    </Link>
  );

  return (
    <>
      {/* Мобильная шапка */}
      <header className="sticky top-0 z-30 flex h-[60px] items-center justify-between bg-night px-4 lg:hidden">
        {brand}
        <button onClick={() => setOpen(true)} className="-mr-2 rounded-xl p-2 text-white/80 hover:bg-white/10 hover:text-white" aria-label="Открыть меню">
          <Icon name="menu" className="h-6 w-6" />
        </button>
      </header>

      {open && <div className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden" onClick={() => setOpen(false)} />}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-night text-white transition-transform duration-200 lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:w-64 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-5 py-5">
          {brand}
          <button onClick={() => setOpen(false)} className="-mr-2 rounded-xl p-2 text-white/70 hover:bg-white/10 lg:hidden" aria-label="Закрыть меню">
            <Icon name="x" />
          </button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3">
          {links.map((l) => {
            const active = isActive(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium no-underline transition ${
                  active ? "bg-white/10 text-white" : "text-slate-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon name={l.icon} className={`h-5 w-5 ${active ? "text-gold" : "text-slate-400"}`} />
                {l.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/10 p-3">
          <div className="flex items-center gap-3 rounded-xl px-2 py-2">
            <Link href="/profile" className="flex min-w-0 flex-1 items-center gap-3 text-white no-underline hover:text-white">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold-soft text-sm font-semibold text-night">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">{userName}</div>
                <div className="text-xs text-slate-400">{roleLabel}</div>
              </div>
            </Link>
            <form action={logout}>
              <button className="rounded-xl p-2 text-slate-400 hover:bg-white/10 hover:text-white" title="Выйти" aria-label="Выйти">
                <Icon name="logout" className="h-5 w-5" />
              </button>
            </form>
          </div>
        </div>
      </aside>
    </>
  );
}
