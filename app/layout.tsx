import type { ReactNode } from "react";

export const metadata = { title: "Ежедневник" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0 }}>
        <main style={{ maxWidth: 640, margin: "0 auto", padding: 24 }}>{children}</main>
      </body>
    </html>
  );
}
