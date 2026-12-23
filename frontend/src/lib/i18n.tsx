"use client";

import { useEffect } from "react";
import { create } from "zustand";
import type { AnatomicalStructure } from "./anatomy/types";

export type Lang = "fr" | "en";
const KEY = "human-x-lang";

/** French until `LanguageSync` has read the saved choice, so the server and the first render agree. */
export const useLang = create<{ lang: Lang }>()(() => ({ lang: "fr" }));

export function setLang(lang: Lang) {
  document.documentElement.lang = lang;
  useLang.setState({ lang });
  try {
    localStorage.setItem(KEY, lang);
  } catch {} // storage can be blocked: the choice then lasts until the page is closed
}

export function LanguageSync() {
  useEffect(() => {
    try {
      if (localStorage.getItem(KEY) === "en") setLang("en");
    } catch {}
  }, []);
  return null;
}

/** `t(french, english)` returns the text in the chosen language. */
export function useT() {
  const lang = useLang((s) => s.lang);
  return (fr: string, en: string) => (lang === "fr" ? fr : en);
}

/** The structure's name in the chosen language. */
export function useName() {
  const lang = useLang((s) => s.lang);
  return (s: AnatomicalStructure) => (lang === "fr" ? s.nameFr : s.name);
}
