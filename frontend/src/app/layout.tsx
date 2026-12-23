import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next, Barlow_Semi_Condensed } from "next/font/google";
import { AppNav } from "@/components/app-nav";
import { LanguageSync } from "@/lib/i18n";
import "./globals.css";

const body = Atkinson_Hyperlegible_Next({ variable: "--font-body", subsets: ["latin", "latin-ext"] });
const display = Barlow_Semi_Condensed({ variable: "--font-display", weight: ["500", "600"], subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: { default: "HUMAN-X 3D", template: "%s | HUMAN-X 3D" },
  description: "Le corps de la femme et de l'homme en 3D : anatomie, exercices et santé",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${body.variable} ${display.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col">
        <LanguageSync />
        <AppNav />
        {children}
      </body>
    </html>
  );
}
