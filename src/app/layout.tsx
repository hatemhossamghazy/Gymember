import type { Metadata } from "next";
import type { Viewport } from "next";
import type { ReactNode } from "react";
import { PwaRegistration } from "@/components/layout/pwa-registration";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gymverse | Personal training",
  description:
    "Plan workouts, record training, and track your progress locally on this device.",
  applicationName: "Gymverse",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Gymverse" },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#111713",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark h-full antialiased" data-scroll-behavior="smooth">
      <body className="min-h-full font-sans">
        {children}
        <PwaRegistration />
      </body>
    </html>
  );
}
