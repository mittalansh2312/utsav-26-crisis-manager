import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700", "800"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "UTSAV ’26 — Festive Crisis Control & Campus Stage Map",
  description:
    "AI-powered Indian college festival crisis manager, interactive campus stage map, and deterministic constraint rescheduler for UTSAV ’26.",
};

export const viewport: Viewport = {
  themeColor: "#140D22",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${jetBrainsMono.variable}`}
      style={{ backgroundColor: "#140D22" }}
      suppressHydrationWarning
    >
      <body
        className="min-h-screen text-[#FAF6F0] antialiased selection:bg-[#FFB703]/30 selection:text-[#FFB703]"
        style={{ backgroundColor: "#140D22" }}
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}