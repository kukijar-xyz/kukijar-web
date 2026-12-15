import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Me } from "./api/types";

export type Theme = "light" | "dark" | "system";

type AppState = {
  viewer: Me | null;
  theme: Theme;
  resolvedTheme: "light" | "dark";
  setTheme: (theme: Theme) => void;
};

const AppContext = createContext<AppState | null>(null);

export function AppProvider({
  viewer,
  children,
}: {
  viewer: Me | null;
  children: ReactNode;
}) {
  const savedTheme = viewer?.theme || "system";
  const [theme, setTheme] = useState<Theme>(savedTheme);
  const [systemTheme, setSystemTheme] = useState<"light" | "dark" | null>(null);
  useEffect(() => setTheme(savedTheme), [savedTheme]);
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const update = () => setSystemTheme(media.matches ? "dark" : "light");
    update();
    media.addEventListener("change", update);

    return () => media.removeEventListener("change", update);
  }, []);
  const resolvedTheme = theme === "system" ? systemTheme || "light" : theme;
  useEffect(() => {
    // Leave the pre-hydration theme intact until the device preference is known.
    if (theme === "system" && systemTheme === null) {
      return;
    }

    document.documentElement.dataset.pick = theme;
    document.documentElement.dataset.theme = resolvedTheme;
  }, [theme, resolvedTheme, systemTheme]);

  return (
    <AppContext.Provider value={{ viewer, theme, resolvedTheme, setTheme }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("AppProvider is missing");
  }

  return context;
}
