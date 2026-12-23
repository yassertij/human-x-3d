"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Choice } from "@/components/choice";
import { setLang, useLang, useT } from "@/lib/i18n";

export function AppNav() {
  const pathname = usePathname();
  const lang = useLang((s) => s.lang);
  const t = useT();
  const links = [["/", t("Accueil", "Home")], ["/anatomy", t("Corps en 3D", "3D body")]];
  return (
    <header className="flex h-14 shrink-0 items-center gap-3 px-3 sm:gap-6 sm:px-5">
      <Link href="/" className="shrink-0 font-heading text-lg font-semibold sm:text-xl">HUMAN-X 3D</Link>
      <nav aria-label={t("Navigation principale", "Main")} className="flex items-center gap-1 font-heading font-medium">
        {links.map(([href, label]) => (
          <Link
            key={href} href={href} aria-current={pathname === href ? "page" : undefined}
            className="rounded-md px-2 py-1 whitespace-nowrap text-muted-foreground hover:text-foreground aria-[current=page]:bg-card aria-[current=page]:text-foreground sm:px-3"
          >
            {label}
          </Link>
        ))}
      </nav>
      <div className="ml-auto">
        <Choice label={t("Langue", "Language")} value={lang} onChange={setLang} options={[["fr", "FR", "Français"], ["en", "EN", "English"]]} />
      </div>
    </header>
  );
}
