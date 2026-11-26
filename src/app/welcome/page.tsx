import Link from "next/link";
import { Icon } from "@/components/Icon";
import { loadTopics } from "@/lib/catalog";
import { DIRECTIONS } from "@/lib/directions";
import { WHATSAPP } from "@/lib/utils";
import { DirectionTabs, type DirectionData } from "./DirectionTabs";
import { SignupForm } from "./SignupForm";

export const revalidate = 60;
export const metadata = {
  title: "Шаңырақ Code — школа ИИ и программирования",
  description: "Онлайн-школа для подростков 14–18 лет: программирование и ИИ, математика, создание игр. Первый урок бесплатный.",
};

const EXTRA: Record<string, { result: string; accent: string; demo: { src: string; label: string } }> = {
  code: { result: "Свой сайт на тему, которую выберет сам", accent: "#e8b64a", demo: { src: "/watch.html?embed", label: "3D-сайт" } },
  math: { result: "Понимает формулы и уверенно решает задачи", accent: "#3cc6dc", demo: { src: "/tesseract.html", label: "4D-тессеракт" } },
  games: { result: "Своя игра со своими 3D-моделями", accent: "#e65f43", demo: { src: "/physics.html", label: "Физика в браузере" } },
};

/** Знак шаңырақ (из логотипа лендинга). */
function Shanyrak({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="gold-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f4d48a" />
          <stop offset="0.55" stopColor="#e8b64a" />
          <stop offset="1" stopColor="#b5862a" />
        </linearGradient>
      </defs>
      <g fill="none" stroke="url(#gold-g)" strokeLinecap="round">
        <circle cx="24" cy="24" r="17" strokeWidth="2.6" />
        <path strokeWidth="2.2" d="M8.3 17.5Q24 12 39.7 17.5M7 24Q24 18.5 41 24M8.3 30.5Q24 25 39.7 30.5M17.5 8.3Q12 24 17.5 39.7M24 7Q18.5 24 24 41M30.5 8.3Q25 24 30.5 39.7" />
        <path strokeWidth="2" d="M43.3 29.2L46.7 30.1M38.1 38.1L40.6 40.6M29.2 43.3L30.1 46.7M18.8 43.3L17.9 46.7M9.9 38.1L7.4 40.6M4.7 29.2L1.3 30.1M4.7 18.8L1.3 17.9M9.9 9.9L7.4 7.4M18.8 4.7L17.9 1.3M29.2 4.7L30.1 1.3M38.1 9.9L40.6 7.4M43.3 18.8L46.7 17.9" />
      </g>
    </svg>
  );
}

/** Крупный шаңырақ для первого экрана: тонкие линии, двойной обод, лучи-уықтар. */
function ShanyrakHero({ className = "" }: { className?: string }) {
  const rays = Array.from({ length: 24 }, (_, i) => (i * 360) / 24);
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="hero-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fbe7b0" />
          <stop offset="0.5" stopColor="#e8b64a" />
          <stop offset="1" stopColor="#9c7020" />
        </linearGradient>
        <radialGradient id="hero-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#e8b64a" stopOpacity="0.28" />
          <stop offset="1" stopColor="#e8b64a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="100" cy="100" r="78" fill="url(#hero-glow)" />
      <g fill="none" stroke="url(#hero-gold)" strokeLinecap="round">
        {rays.map((a) => (
          <line key={a} x1="100" y1="12" x2="100" y2={a % 30 === 0 ? 2 : 7} stroke="#e8b64a" strokeOpacity={a % 30 === 0 ? 0.95 : 0.55} strokeWidth={a % 30 === 0 ? 2.2 : 1.2} transform={`rotate(${a} 100 100)`} />
        ))}
        <circle cx="100" cy="100" r="78" strokeWidth="1" strokeDasharray="1 5" opacity="0.7" />
        <circle cx="100" cy="100" r="70" strokeWidth="4.5" />
        <circle cx="100" cy="100" r="63" strokeWidth="1.2" opacity="0.8" />
        <path strokeWidth="3" d="M38 76Q100 56 162 76M33 100Q100 79 167 100M38 124Q100 103 162 124M76 38Q56 100 76 162M100 33Q79 100 100 167M124 38Q103 100 124 162" />
        {[[76, 76], [100, 68], [124, 76], [68, 100], [100, 90], [132, 100], [76, 124], [100, 112], [124, 124]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="2.6" fill="#f4d48a" stroke="none" />
        ))}
      </g>
    </svg>
  );
}

/** Полоса казахского орнамента «мүйіз» — как на лендинге. */
function Ornament() {
  const horn = (
    <g fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M60 78C60 50 72 30 92 30C108 30 112 52 102 62C94 70 80 66 82 54C83 47 92 46 94 52" />
      <path d="M60 78C60 50 48 30 28 30C12 30 8 52 18 62C26 70 40 66 38 54C37 47 28 46 26 52" />
      <path d="M60 78V108" />
      <path d="M60 98C60 90 70 86 76 90C80 93 78 99 73 98" />
      <path d="M60 98C60 90 50 86 44 90C40 93 42 99 47 98" />
      <path d="M60 18L67 28L60 38L53 28Z" />
    </g>
  );
  return (
    <svg className="block h-[38px] w-full" aria-hidden="true">
      <defs>
        <symbol id="lp-horn" viewBox="0 0 120 120">{horn}</symbol>
        <pattern id="lp-orn" width="76" height="38" patternUnits="userSpaceOnUse">
          <use href="#lp-horn" x="2" y="1" width="36" height="36" style={{ color: "#e8b64a" }} />
          <use href="#lp-horn" x="38" y="1" width="36" height="36" transform="rotate(180 56 19)" style={{ color: "#3cc6dc" }} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#lp-orn)" />
    </svg>
  );
}

const STEPS = [
  { icon: "play", title: "Видео", text: "Короткий понятный урок от учителя" },
  { icon: "book", title: "Теория", text: "Главное — коротко, с примерами кода" },
  { icon: "sparkles", title: "Задания", text: "Проверяются сразу, как в Duolingo" },
  { icon: "award", title: "Проект", text: "Свой сайт или игра в портфолио" },
];

const AI_RULES = [
  { title: "Сначала думает сам", text: "Пробует решить задачу и только потом спрашивает ИИ." },
  { title: "Проверяет ответы", text: "ИИ может ошибаться, поэтому каждый ответ проверяется." },
  { title: "Понимает, что сделал", text: "Сдаёт только то, что может объяснить сам." },
];

export default async function Welcome() {
  const keys = Object.keys(DIRECTIONS) as (keyof typeof DIRECTIONS)[];
  const loaded = await Promise.all(keys.map((k) => loadTopics(k)));
  const items: DirectionData[] = keys.map((k, i) => ({
    key: k,
    title: DIRECTIONS[k].title,
    short: DIRECTIONS[k].short,
    learn: DIRECTIONS[k].learn,
    icon: DIRECTIONS[k].icon,
    ...EXTRA[k],
    topics: loaded[i].topics,
  }));

  return (
    <div className="min-h-screen overflow-x-hidden bg-night text-milk">
      {/* Шапка */}
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-night/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:h-[72px] sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 text-milk no-underline hover:text-milk">
            <Shanyrak className="h-9 w-9" />
            <span className="leading-none">
              <span className="font-display block text-[15px] font-bold">Шаңырақ Code</span>
              <span className="mt-1 hidden text-[11px] text-slate-400 sm:block">школа ИИ и программирования</span>
            </span>
          </Link>
          <nav className="ml-auto hidden items-center gap-7 text-[15px] md:flex">
            <a href="#learn" className="text-slate-300 no-underline hover:text-milk">Чему научим</a>
            <a href="#how" className="text-slate-300 no-underline hover:text-milk">Как учимся</a>
            <a href="#join" className="text-slate-300 no-underline hover:text-milk">Запись</a>
          </nav>
          <Link href="/login" className="lp-btn lp-btn-gold ml-auto min-h-10 px-5 text-sm md:ml-0">Войти</Link>
        </div>
      </header>

      {/* Первый экран */}
      <section className="relative">
        <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(circle at 78% 35%, rgba(232,182,74,.16), transparent 42%), radial-gradient(circle at 10% 90%, rgba(60,198,220,.10), transparent 40%)" }} />
        <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-4 pt-8 pb-12 sm:px-6 md:grid-cols-[1.1fr_1fr] md:pt-16 md:pb-20">
          <div className="order-2 md:order-1">
            <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-xs font-semibold text-gold">
              <span className="h-1.5 w-1.5 rounded-full bg-gold" /> Онлайн · подростки 14–18 лет
            </span>
            <h1 className="mt-5 text-[40px] leading-[1.05] text-milk sm:text-6xl">
              Код, математика <br />и <span className="text-gold">свои игры</span>
            </h1>
            <p className="mt-5 max-w-md text-lg text-slate-300">
              Онлайн-школа, где учатся шаг за шагом: видео, теория и задания с мгновенной проверкой. Первый урок — бесплатный.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <a href="#join" className="lp-btn lp-btn-gold">Записаться на бесплатный урок</a>
              <a href="#learn" className="lp-btn lp-btn-ghost">Чему научим <Icon name="down" className="h-4 w-4" /></a>
            </div>
            <dl className="mt-9 grid max-w-md grid-cols-3 gap-3">
              {[
                ["3", "направления"],
                ["1-й", "урок бесплатно"],
                ["свой", "проект в итоге"],
              ].map(([v, l]) => (
                <div key={l} className="rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3 py-3">
                  <dt className="font-display text-xl font-bold text-gold">{v}</dt>
                  <dd className="mt-0.5 text-xs leading-tight text-slate-400">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="order-1 flex justify-center md:order-2">
            <div className="relative aspect-square w-[min(68vw,340px)] md:w-[min(38vw,440px)]">
              <div className="absolute inset-[12%] rounded-full bg-gold/20 blur-3xl" />
              <ShanyrakHero className="relative h-full w-full animate-[spin_120s_linear_infinite] drop-shadow-[0_0_24px_rgba(232,182,74,.35)]" />
            </div>
          </div>
        </div>
        <Ornament />
      </section>

      {/* Чему научим */}
      <section id="learn" className="scroll-mt-16 py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="lp-eyebrow">Чему научим</div>
          <h2 className="lp-h2">Выбери направление</h2>
          <p className="mt-3 max-w-xl text-slate-400">Нажми на направление, чтобы увидеть темы курса. На пробном уроке поможем понять, с чего начать.</p>
          <div className="mt-8">
            <DirectionTabs items={items} whatsapp={WHATSAPP} />
          </div>
        </div>
      </section>

      {/* Как проходит урок */}
      <section id="how" className="scroll-mt-16 border-y border-white/[0.06] bg-night-2/60 py-16 sm:py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <div className="lp-eyebrow">Как учимся</div>
            <h2 className="lp-h2">Урок — как игра, а знания — настоящие</h2>
            <p className="mt-3 max-w-lg text-slate-400">Каждый урок разбит на короткие шаги. Следующий урок открывается, когда пройден предыдущий, — поэтому ничего не теряется.</p>
            <ol className="mt-8 grid gap-3 sm:grid-cols-2">
              {STEPS.map((s, i) => (
                <li key={s.title} className="flex gap-3.5 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-gold"><Icon name={s.icon} className="h-5 w-5" /></span>
                  <div>
                    <div className="font-semibold text-milk"><span className="text-slate-500">{i + 1}.</span> {s.title}</div>
                    <div className="mt-0.5 text-sm text-slate-400">{s.text}</div>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Мини-экран урока */}
          <div className="mx-auto w-full max-w-[320px]">
            <div className="rounded-[2.4rem] border border-white/10 bg-[#050b1e] p-3 shadow-2xl shadow-black/50">
              <div className="overflow-hidden rounded-[1.9rem] bg-[#f5f6fb] text-slate-900">
                <div className="flex items-center gap-2 px-4 pt-5">
                  <Icon name="x" className="h-4 w-4 text-slate-400" />
                  <div className="flex flex-1 gap-1">
                    <span className="h-2 flex-1 rounded-full bg-emerald-400" />
                    <span className="h-2 flex-1 rounded-full bg-emerald-400" />
                    <span className="h-2 flex-1 rounded-full bg-indigo-500" />
                    <span className="h-2 flex-1 rounded-full bg-slate-200" />
                  </div>
                </div>
                <div className="px-4 pt-5 pb-4">
                  <div className="text-[11px] font-semibold text-indigo-600">✦ Вопрос · шаг 3 из 4</div>
                  <div className="mt-2 text-[15px] font-semibold">Что выведет print(2 + 3)?</div>
                  <div className="mt-4 space-y-2">
                    {["23", "5", "2 + 3"].map((o, i) => (
                      <div key={o} className={`flex items-center gap-3 rounded-xl border-2 px-3 py-2.5 text-sm font-medium ${i === 1 ? "border-emerald-400 bg-emerald-50" : "border-slate-200 bg-white"}`}>
                        <span className={`flex h-6 w-6 items-center justify-center rounded-md border-2 text-[11px] font-bold ${i === 1 ? "border-indigo-500 bg-indigo-500 text-white" : "border-slate-200 text-slate-400"}`}>{"ABC"[i]}</span>
                        {o}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="border-t-2 border-emerald-200 bg-emerald-50 px-4 pt-3 pb-5">
                  <div className="flex items-center gap-2 text-sm font-bold text-emerald-800">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white"><Icon name="check" className="h-3.5 w-3.5" /></span>
                    Верно!
                  </div>
                  <div className="mt-3 rounded-xl bg-emerald-600 py-2.5 text-center text-sm font-semibold text-white">Продолжить</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ИИ */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="lp-eyebrow">Работа с ИИ</div>
          <h2 className="lp-h2">ИИ — напарник, а не шпаргалка</h2>
          <div className="mt-8 grid gap-3 md:grid-cols-3">
            {AI_RULES.map((r, i) => (
              <div key={r.title} className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-5">
                <div className="font-display text-3xl font-bold text-gold/40">0{i + 1}</div>
                <div className="mt-2 font-semibold text-milk">{r.title}</div>
                <div className="mt-1 text-sm text-slate-400">{r.text}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Запись */}
      <section id="join" className="scroll-mt-16 pb-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid overflow-hidden rounded-[2rem] border border-gold/20 bg-gradient-to-br from-night-3 to-night-2 md:grid-cols-[1fr_1.05fr]">
            <div className="relative p-7 sm:p-10">
              <div className="lp-eyebrow">Есік ашық</div>
              <h2 className="lp-h2">Первый урок — бесплатно</h2>
              <p className="mt-3 text-slate-300">Заполни три поля — заявка откроется в WhatsApp. Мы ответим и подберём время.</p>
              <ul className="mt-6 space-y-3 text-[15px]">
                {["Знакомимся и узнаём, что тебе интересно", "Вместе собираем первый мини-проект", "Подбираем направление и план занятий"].map((x) => (
                  <li key={x} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold text-night"><Icon name="check" className="h-3 w-3" /></span>
                    <span className="text-slate-200">{x}</span>
                  </li>
                ))}
              </ul>
              <Shanyrak className="pointer-events-none absolute -right-10 -bottom-12 hidden h-56 w-56 opacity-10 md:block" />
            </div>
            <div className="border-t border-white/[0.06] bg-night/40 p-7 sm:p-10 md:border-t-0 md:border-l">
              <SignupForm whatsapp={WHATSAPP} directions={items.map((i) => i.title)} />
            </div>
          </div>
        </div>
      </section>

      <Ornament />
      <footer className="py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 text-sm text-slate-400 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2 text-milk">
            <Shanyrak className="h-7 w-7" /> <span className="font-display font-bold">Шаңырақ Code</span>
          </div>
          <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 sm:ml-auto">
            <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer" className="text-slate-300 no-underline hover:text-milk">WhatsApp</a>
            <a href="/legal.html" className="text-slate-300 no-underline hover:text-milk">Документы</a>
            <Link href="/login" className="text-slate-300 no-underline hover:text-milk">Личный кабинет</Link>
          </div>
          <div className="text-xs">© {new Date().getFullYear()}</div>
        </div>
      </footer>

      {/* Плавающая кнопка на телефоне */}
      <a
        href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent("Сәлем! Хочу на бесплатный пробный урок в Шаңырақ Code.")}`}
        target="_blank"
        rel="noopener noreferrer"
        className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex items-center gap-2 rounded-full bg-[#25d366] px-4 py-3 text-sm font-semibold text-white no-underline shadow-lg shadow-black/30 hover:text-white md:hidden"
        aria-label="Записаться через WhatsApp"
      >
        <Icon name="message" className="h-4 w-4" /> Бесплатный урок
      </a>
    </div>
  );
}
