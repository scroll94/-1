import type { Metadata } from "next";
import "@fontsource-variable/onest";
import "@fontsource-variable/unbounded";
import "./globals.css";

export const viewport = { themeColor: "#0a1430" };

export const metadata: Metadata = {
  title: process.env.NEXT_PUBLIC_SITE_NAME || "Онлайн-школа",
  description: "Уроки, видео и домашние задания",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
