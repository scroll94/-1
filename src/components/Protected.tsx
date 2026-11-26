"use client";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";

/** Плавающий водяной знак с логином ученика: если видео сольют, видно — кто. */
export function Watermark({ text }: { text: string }) {
  const [pos, setPos] = useState({ top: 12, left: 10 });
  useEffect(() => {
    const t = setInterval(() => setPos({ top: 8 + Math.random() * 76, left: 4 + Math.random() * 62 }), 7000);
    return () => clearInterval(t);
  }, []);
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute z-10 select-none text-[11px] font-semibold whitespace-nowrap text-white/35 transition-all duration-[2000ms] sm:text-sm"
      style={{ top: `${pos.top}%`, left: `${pos.left}%`, textShadow: "0 1px 2px rgba(0,0,0,.4)" }}
    >
      {text}
    </div>
  );
}

/** Видео без кнопки скачивания, с водяным знаком и своим полноэкранным режимом (чтобы знак оставался). */
export function ProtectedVideo({ src, youtube, watermark }: { src?: string; youtube?: string; watermark: string }) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const onHide = () => {
      if (document.hidden) video.current?.pause();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, []);

  const fullscreen = () => {
    const el = box.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen?.().catch(() => {});
  };

  return (
    <div ref={box} className="relative aspect-video w-full overflow-hidden bg-black" onContextMenu={(e) => e.preventDefault()}>
      {src ? (
        <video
          ref={video}
          src={src}
          controls
          playsInline
          preload="metadata"
          controlsList="nodownload nofullscreen noremoteplayback"
          disablePictureInPicture
          draggable={false}
          className="h-full w-full"
        />
      ) : youtube ? (
        <iframe
          src={`${youtube}?rel=0&modestbranding=1`}
          className="h-full w-full"
          allow="accelerometer; encrypted-media; gyroscope"
          allowFullScreen={false}
        />
      ) : null}
      <Watermark text={watermark} />
      <button
        type="button"
        onClick={fullscreen}
        className="absolute top-2 right-2 z-20 rounded-lg bg-black/50 p-2 text-white/90 backdrop-blur hover:bg-black/70"
        aria-label="Во весь экран"
      >
        <Icon name="expand" className="h-4 w-4" />
      </button>
    </div>
  );
}

/** Ограничения на странице урока: нет правой кнопки, копирования, печати; PrintScreen — затемнение. */
export function ContentGuard({ children }: { children: React.ReactNode }) {
  const [blank, setBlank] = useState(false);
  useEffect(() => {
    const block = (e: Event) => e.preventDefault();
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (e.key === "PrintScreen") {
        setBlank(true);
        navigator.clipboard?.writeText("").catch(() => {});
        setTimeout(() => setBlank(false), 1500);
      }
      if ((e.ctrlKey || e.metaKey) && ["s", "p", "u"].includes(k)) e.preventDefault();
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && ["i", "j", "c", "s"].includes(k)) e.preventDefault();
    };
    document.addEventListener("contextmenu", block);
    document.addEventListener("copy", block);
    document.addEventListener("dragstart", block);
    window.addEventListener("keyup", onKey);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("contextmenu", block);
      document.removeEventListener("copy", block);
      document.removeEventListener("dragstart", block);
      window.removeEventListener("keyup", onKey);
      window.removeEventListener("keydown", onKey);
    };
  }, []);
  return (
    <div className="protected select-none">
      {children}
      {blank && <div className="fixed inset-0 z-[100] bg-black" />}
    </div>
  );
}
