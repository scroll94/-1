import { Fragment } from "react";

/** Простая разметка без HTML: # заголовок, - список, 1. список, ``` код ```, **жирный**, `код`, > заметка. */
function inline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**")) return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (p.startsWith("`") && p.endsWith("`"))
      return <code key={i} className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[0.9em] text-pink-700">{p.slice(1, -1)}</code>;
    return <Fragment key={i}>{p}</Fragment>;
  });
}

export function RichText({ text }: { text: string }) {
  const lines = text.replace(/\r/g, "").split("\n");
  const out: React.ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim().startsWith("```")) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) code.push(lines[i++]);
      i++;
      out.push(
        <pre key={out.length} className="overflow-x-auto rounded-xl bg-[#0f1c40] p-4 font-mono text-[13px] leading-relaxed text-slate-100">
          <code>{code.join("\n")}</code>
        </pre>,
      );
      continue;
    }
    if (/^\s*[-*]\s+/.test(line) || /^\s*\d+[.)]\s+/.test(line)) {
      const ordered = /^\s*\d/.test(line);
      const items: string[] = [];
      while (i < lines.length && (ordered ? /^\s*\d+[.)]\s+/ : /^\s*[-*]\s+/).test(lines[i])) {
        items.push(lines[i].replace(ordered ? /^\s*\d+[.)]\s+/ : /^\s*[-*]\s+/, ""));
        i++;
      }
      const L = ordered ? "ol" : "ul";
      out.push(
        <L key={out.length} className={`space-y-1.5 pl-6 ${ordered ? "list-decimal" : "list-disc"} marker:text-indigo-500`}>
          {items.map((it, k) => <li key={k}>{inline(it)}</li>)}
        </L>,
      );
      continue;
    }
    if (/^#{1,3}\s/.test(line)) {
      const level = line.match(/^#+/)![0].length;
      const cls = level === 1 ? "text-xl font-bold" : level === 2 ? "text-lg font-bold" : "font-semibold";
      out.push(<div key={out.length} className={`${cls} text-slate-900`}>{inline(line.replace(/^#+\s/, ""))}</div>);
      i++;
      continue;
    }
    if (line.startsWith(">")) {
      out.push(
        <div key={out.length} className="rounded-xl border-l-4 border-amber-400 bg-amber-50 px-4 py-3 text-amber-900">
          {inline(line.replace(/^>\s?/, ""))}
        </div>,
      );
      i++;
      continue;
    }
    if (!line.trim()) {
      i++;
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|>|```|\s*[-*]\s|\s*\d+[.)]\s)/.test(lines[i])) para.push(lines[i++]);
    out.push(<p key={out.length}>{inline(para.join(" "))}</p>);
  }
  return <div className="space-y-4 leading-relaxed text-slate-700">{out}</div>;
}
