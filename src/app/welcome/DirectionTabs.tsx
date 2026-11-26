"use client";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import type { CatalogTopic } from "@/lib/catalog";

export type DirectionData = {
  key: string;
  title: string;
  short: string;
  learn: string[];
  result: string;
  accent: string;
  icon: string;
  demo: { src: string; label: string };
  topics: CatalogTopic[];
};

export function DirectionTabs({ items, whatsapp }: { items: DirectionData[]; whatsapp: string }) {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState<number | null>(0);
  const [demo, setDemo] = useState(false);
  const d = items[active];
  const shown = d.topics.slice(0, 6);
  const lessonsTotal = d.topics.reduce((n, t) => n + t.lessons.length, 0);
  const wa = `https://wa.me/${whatsapp}?text=${encodeURIComponent(`Сәлем! Хочу на бесплатный пробный урок по направлению «${d.title}».`)}`;

  return (
    <div style={{ ["--acc" as string]: d.accent }}>
      {/* Вкладки направлений */}
      <div role="tablist" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-3 sm:px-0">
        {items.map((it, i) => (
          <button
            key={it.key}
            role="tab"
            aria-selected={i === active}
            onClick={(e) => {
              setActive(i);
              setOpen(0);
              e.currentTarget.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
            }}
            className={`flex min-w-[220px] shrink-0 items-center gap-3 rounded-2xl border px-4 py-3.5 text-left transition sm:min-w-0 ${
              i === active ? "border-transparent bg-white/[0.07] shadow-[inset_0_0_0_1.5px_var(--tab)]" : "border-white/10 hover:border-white/20 hover:bg-white/[0.03]"
            }`}
            style={{ ["--tab" as string]: it.accent }}
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: `${it.accent}22`, color: it.accent }}>
              <Icon name={it.icon} className="h-5 w-5" />
            </span>
            <span className="font-display text-[15px] leading-tight font-bold text-milk">{it.title}</span>
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.15fr] lg:gap-8">
        {/* Слева: о направлении */}
        <div className="rounded-3xl border border-white/10 bg-night-2/70 p-6 sm:p-8">
          <p className="text-lg text-slate-200">{d.short}</p>
          <div className="mt-6 text-xs font-bold tracking-[0.18em] uppercase" style={{ color: d.accent }}>Чему научится</div>
          <ul className="mt-3 space-y-2.5">
            {d.learn.map((x) => (
              <li key={x} className="flex items-start gap-3 text-[15px] text-milk">
                <span className="mt-[7px] h-2 w-2 shrink-0 rotate-45" style={{ background: d.accent }} />
                {x}
              </li>
            ))}
          </ul>
          <div className="mt-6 rounded-2xl p-4" style={{ background: `${d.accent}14`, boxShadow: `inset 0 0 0 1px ${d.accent}40` }}>
            <div className="text-xs font-bold tracking-[0.18em] uppercase" style={{ color: d.accent }}>В итоге</div>
            <div className="mt-1 font-semibold text-milk">{d.result}</div>
          </div>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <a href={wa} target="_blank" rel="noopener noreferrer" className="lp-btn lp-btn-gold flex-1">
              Записаться
            </a>
            <button type="button" onClick={() => setDemo(true)} className="lp-btn lp-btn-ghost flex-1">
              <Icon name="play" className="h-4 w-4" /> {d.demo.label}
            </button>
          </div>
        </div>

        {/* Справа: темы */}
        <div>
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <div className="font-display text-lg font-bold text-milk">Темы курса</div>
            <div className="text-sm text-slate-400">
              {d.topics.length} тем{lessonsTotal ? ` · ${lessonsTotal} уроков` : ""}
            </div>
          </div>
          <ol className="space-y-2">
            {shown.map((t, i) => {
              const isOpen = open === i;
              const canOpen = t.lessons.length > 0 || !!t.text;
              return (
                <li key={`${d.key}-${i}`} className={`overflow-hidden rounded-2xl border transition ${isOpen ? "border-white/15 bg-white/[0.05]" : "border-white/[0.07] bg-white/[0.02]"}`}>
                  <button
                    type="button"
                    onClick={() => canOpen && setOpen(isOpen ? null : i)}
                    className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left"
                    aria-expanded={isOpen}
                  >
                    <span
                      className="font-display flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold"
                      style={isOpen ? { background: d.accent, color: "#0a1430" } : { background: `${d.accent}1f`, color: d.accent }}
                    >
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1 text-[15px] font-semibold text-milk">{t.title}</span>
                    {t.lessons.length > 0 && <span className="hidden text-xs text-slate-400 sm:inline">{t.lessons.length} ур.</span>}
                    {canOpen && <Icon name="down" className={`h-4 w-4 shrink-0 text-slate-400 transition ${isOpen ? "rotate-180" : ""}`} />}
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 pl-[66px]">
                      {t.text && <p className="text-sm text-slate-300">{t.text}</p>}
                      {t.lessons.length > 0 && (
                        <ul className="mt-2 space-y-1.5">
                          {t.lessons.map((l, k) => (
                            <li key={k} className="flex items-center gap-2 text-sm text-slate-200">
                              <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: d.accent }} />
                              <span className="flex-1">{l.title}</span>
                              <span className="flex gap-2 text-xs text-slate-500">
                                {l.video > 0 && <span className="flex items-center gap-0.5"><Icon name="play" className="h-3 w-3" />{l.video}</span>}
                                {l.quiz > 0 && <span className="flex items-center gap-0.5"><Icon name="sparkles" className="h-3 w-3" />{l.quiz}</span>}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
          <Link href={`/program/${d.key}`} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold no-underline hover:underline" style={{ color: d.accent }}>
            {d.topics.length > shown.length ? `Все ${d.topics.length} тем` : "Подробная программа"} <Icon name="chevron" className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {demo && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm" onClick={() => setDemo(false)}>
          <div className="relative h-[80vh] w-full max-w-5xl overflow-hidden rounded-3xl border border-white/10 bg-night" onClick={(e) => e.stopPropagation()}>
            <iframe src={d.demo.src} title={d.demo.label} className="h-full w-full" />
            <button type="button" onClick={() => setDemo(false)} className="absolute top-3 right-3 rounded-full bg-black/60 p-2.5 text-white hover:bg-black/80" aria-label="Закрыть">
              <Icon name="x" className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
