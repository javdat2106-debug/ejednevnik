import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "Стратегия жизни — ежедневник",
  description: "Персональный ежедневник: цели, матрица Эйзенхауэра, привычки, проекты, финансы.",
  manifest: "/manifest.webmanifest",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1f6f50" };

const themeScript = `try{var t=localStorage.getItem('sd-theme');if(t)document.documentElement.dataset.theme=t;var f=localStorage.getItem('sd-font');if(f)document.documentElement.dataset.font=f}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" data-theme="light" data-font="md" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
