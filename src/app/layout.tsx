import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ToastProvider } from "@/components/ui/Toast";
import { AmbientLineArt } from "@/components/ui/AmbientLineArt";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: {
    default: "Yuverse — A Universe of Stories.",
    template: "%s | Yuverse",
  },
  description:
    "Independent digital publishing house and literary platform from Sri Lanka for readers worldwide. Home of The College of Zodiac – Book I by Gagana Yushan.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  icons: {
    icon: "/brand/yuverse-crown.png",
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('yuverse-theme');if(t==='dark'||t==='light'){document.documentElement.setAttribute('data-theme',t);}}catch(e){}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Manrope:wght@400;500;600;700&display=swap"
        />
      </head>
      <body>
        <AmbientLineArt />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
