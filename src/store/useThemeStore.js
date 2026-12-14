import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useThemeStore = create(
  persist(
    (set, get) => ({
      theme: "light", // Default is light mode
      toggleTheme: () => {
        const nextTheme = get().theme === "light" ? "dark" : "light";
        const root = document.documentElement;
        if (nextTheme === "dark") {
          root.classList.add("dark");
        } else {
          root.classList.remove("dark");
        }
        set({ theme: nextTheme });
      },
      initTheme: () => {
        const current = get().theme;
        const root = document.documentElement;
        if (current === "dark") {
          root.classList.add("dark");
        } else {
          root.classList.remove("dark");
        }
      },
    }),
    { name: "mexus-theme" }
  )
);