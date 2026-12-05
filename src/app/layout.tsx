import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { SiteShell } from "@/components/layout/site-shell";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { getPublicSiteProfile } from "@/server/content/content-service";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-display",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Augustine Ezekiel — AI Engineer & Product Developer",
    template: "%s | Augustine Ezekiel",
  },
  description:
    "Personal portfolio of Augustine Ezekiel — AI Engineer & Product Developer building practical AI-powered products, workflow automations, and business solutions.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Synchronously apply stored/OS theme and first-visit intro guard before hydration to prevent flicker.
const INIT_SCRIPT = `
(function(){
  try {
    var saved = localStorage.getItem('ae_theme_preference');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (saved === 'dark' || (!saved && prefersDark)) {
      document.documentElement.classList.add('dark');
    }
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced && sessionStorage.getItem('ae_intro_revealed') !== '1') {
      document.documentElement.dataset.introPending = '1';
    }
  } catch (e) {}
})();
`;

export default async function RootLayout({ children }: { children: ReactNode }) {
  const profile = await getPublicSiteProfile();

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: INIT_SCRIPT }} />
      </head>
      <body className="antialiased">
        <ThemeProvider>
          <SiteShell profile={profile}>{children}</SiteShell>
        </ThemeProvider>
      </body>
    </html>
  );
}
