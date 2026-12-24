"use client";
import { useEffect } from "react";

/** Browsers word "please fill this in" in the device's language. This keeps those messages in English. */
export function EnglishForms() {
  useEffect(() => {
    const clear = (e: Event) => {
      const form = (e.target as Element | null)?.closest?.("form");
      for (const f of form?.elements ?? []) (f as HTMLInputElement).setCustomValidity?.("");
    };
    const say = (e: Event) => {
      const f = e.target as HTMLInputElement, v = f.validity;
      f.setCustomValidity(v.valueMissing ? (f.type === "radio" || f.type === "checkbox" || f.tagName === "SELECT" ? "Please choose one." : "Please fill this in.") : v.tooShort ? "Please write a little more." : "Please check this.");
    };
    document.addEventListener("invalid", say, true);
    document.addEventListener("click", clear, true);
    document.addEventListener("input", clear, true);
    return () => { document.removeEventListener("invalid", say, true); document.removeEventListener("click", clear, true); document.removeEventListener("input", clear, true); };
  }, []);
  return null;
}
