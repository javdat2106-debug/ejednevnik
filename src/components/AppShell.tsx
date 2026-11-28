"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { store, useData, useReady } from "@/lib/store";
import { getDict } from "@/lib/i18n";
import { Button } from "./ui";

const MAIN = [
  ["/", "dashboard", "🏠"],
  ["/day/", "day", "📅"],
  ["/tasks/", "tasks", "🧭"],
  ["/week/", "week", "🗓"],
  ["/review/", "review", "📊"],
  ["/goals/", "goals", "🎯"],
  ["/habits/", "habits", "✅"],
  ["/spirit/", "spirit", "🕌"],
  ["/health/", "health", "🌿"],
  ["/projects/", "projects", "💼"],
  ["/finance/", "finance", "💰"],
  ["/ideas/", "ideas", "💡"],
  ["/settings/", "settings", "⚙️"],
] as const;
const MOBILE = ["/", "/day/", "/tasks/", "/habits/"];

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname() || "/";
  const ready = useReady();
  const data = useData();
  const t = getDict(data.settings.lang);
  const [moreAt, setMoreAt] = useState<string | null>(null);
  const more = moreAt === path;
  const setMore = (v: boolean | ((m: boolean) => boolean)) =>
    setMoreAt((cur) => ((typeof v === "function" ? v(cur === path) : v) ? path : null));

  useEffect(() => {
    void store.init();
    if ("serviceWorker" in navigator && location.hostname !== "localhost")
      navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = data.settings.theme;
    document.documentElement.dataset.font = data.settings.fontSize;
    document.documentElement.lang = data.settings.lang;
    try {
      localStorage.setItem("sd-theme", data.settings.theme);
      localStorage.setItem("sd-font", data.settings.fontSize);
    } catch {
      /* ignore */
    }
  }, [data.settings.theme, data.settings.fontSize, data.settings.lang]);

  const visible = MAIN.filter(([href]) =>
    href === "/spirit/"
      ? data.settings.spiritEnabled
      : href === "/health/"
        ? data.settings.healthEnabled
        : true,
  );
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href.replace(/\/$/, "")));
  const label = (k: string) => (t.nav as Record<string, string>)[k];

  return (
    <div className="min-h-screen md:flex">
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 btn btn-primary">
        К содержимому
      </a>
      <nav
        aria-label="Основная навигация"
        className="hidden md:flex flex-col gap-1 w-56 shrink-0 p-3 sticky top-0 h-screen overflow-y-auto border-r"
        style={{ borderColor: "var(--border)", background: "var(--surface)" }}
      >
        <Link href="/" className="serif text-xl font-semibold px-2 py-3">
          ✦ {t.appName}
        </Link>
        {visible.map(([href, key, icon]) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(href) ? "page" : undefined}
            className="px-3 py-2 rounded-lg flex gap-2 items-center text-sm"
            style={isActive(href) ? { background: "var(--accent)", color: "var(--accent-fg)" } : undefined}
          >
            <span aria-hidden>{icon}</span>
            {label(key)}
          </Link>
        ))}
      </nav>
      <main id="content" className="flex-1 min-w-0 px-4 py-5 pb-28 md:pb-8 md:px-8 max-w-6xl w-full mx-auto">
        {ready ? (
          children
        ) : (
          <p role="status" style={{ color: "var(--muted)" }}>
            Загрузка…
          </p>
        )}
      </main>
      <nav
        aria-label="Мобильная навигация"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 flex justify-around border-t py-1"
        style={{ background: "var(--surface)", borderColor: "var(--border)" }}
      >
        {MAIN.filter(([h]) => MOBILE.includes(h)).map(([href, key, icon]) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(href) ? "page" : undefined}
            className="flex flex-col items-center text-xs px-3 py-1 min-w-14"
            style={{ color: isActive(href) ? "var(--accent)" : "var(--muted)" }}
          >
            <span aria-hidden className="text-lg">
              {icon}
            </span>
            {label(key)}
          </Link>
        ))}
        <button
          type="button"
          onClick={() => setMore((m) => !m)}
          aria-expanded={more}
          className="flex flex-col items-center text-xs px-3 py-1 min-w-14"
          style={{ color: "var(--muted)" }}
        >
          <span aria-hidden className="text-lg">
            ☰
          </span>
          Ещё
        </button>
      </nav>
      {more && (
        <div
          className="md:hidden fixed inset-x-0 bottom-14 z-40 card grid grid-cols-3 gap-2 m-2"
          role="menu"
          aria-label="Все разделы"
        >
          {visible.map(([href, key, icon]) => (
            <Link key={href} role="menuitem" href={href} className="btn flex-col h-auto py-2 text-xs">
              <span aria-hidden>{icon}</span>
              {label(key)}
            </Link>
          ))}
          <Button size="sm" onClick={() => setMore(false)} className="col-span-3">
            Закрыть
          </Button>
        </div>
      )}
    </div>
  );
}
