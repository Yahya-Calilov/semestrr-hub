import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SemestrHub — Dərs cədvəli və jurnal",
  description:
    "SemestrHub — dərs cədvəli, jurnal və fayl idarəetməsi. Qaldığın yerdən davam et.",
  icons: {
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%233b82f6'/%3E%3Cg fill='none' stroke='%23fff' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6.5 14.2 16 9l9.5 5.2-9.5 5.2z'/%3E%3Cpath d='M11 16.6V20.2c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5v-3.6'/%3E%3Cpath d='M25.5 14.2v4.8'/%3E%3C/g%3E%3C/svg%3E",
  },
};

export const viewport: Viewport = {
  themeColor: "#111315",
  width: "device-width",
  initialScale: 1,
};

/** İlk boyamadan əvvəl saxlanılmış temanı tətbiq edir (flash-in qarşısını alır). */
const themeInit = `(function(){try{var t=localStorage.getItem('semesterhub_theme');if(t!=='light'&&t!=='dark'){t='dark';}document.documentElement.setAttribute('data-theme',t);var m=document.querySelector('meta[name="theme-color"]');if(m){m.setAttribute('content',t==='light'?'#f7f8f9':'#111315');}}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="az" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
