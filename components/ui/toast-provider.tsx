"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { ThemeContext, ToastContext, type AppTheme } from "@/hooks/use-toast";
import { PENDING_TOAST_STORAGE_KEY } from "@/hooks/use-toast";

const themes: AppTheme[] = ["light", "dark", "ocean", "violet"];
import { Icon } from "@/components/ui/icon";

export function ToastProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [toast, setToast] = useState<{
    message: string;
    variant: "success" | "error";
  } | null>(null);
  const [theme, setThemeState] = useState<AppTheme>("light");
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notify = useCallback((message: string, variant: "success" | "error" = "success") => {
    if (timeout.current) clearTimeout(timeout.current);
    setToast({ message, variant });
    timeout.current = setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(
    () => () => {
      if (timeout.current) clearTimeout(timeout.current);
    },
    [],
  );

  useEffect(() => {
    const pendingToast = window.sessionStorage.getItem(PENDING_TOAST_STORAGE_KEY);
    if (!pendingToast) return;

    window.sessionStorage.removeItem(PENDING_TOAST_STORAGE_KEY);
    notify(pendingToast, "success");
  }, [pathname, notify]);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("marketly-theme");
    const preferredTheme: AppTheme = window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
    const initialTheme = themes.find((option) => option === savedTheme) ?? preferredTheme;

    setThemeState(initialTheme);
    document.documentElement.dataset.theme = initialTheme;
  }, []);

  const setTheme = useCallback((nextTheme: AppTheme) => {
    document.documentElement.dataset.theme = nextTheme;
    window.localStorage.setItem("marketly-theme", nextTheme);
    setThemeState(nextTheme);
  }, []);

  return (
    <ToastContext.Provider value={{ notify }}>
      <ThemeContext.Provider value={{ theme, setTheme }}>
        {children}
        {toast && (
          <div
            className={`toast-message toast-${toast.variant}`}
            role={toast.variant === "error" ? "alert" : "status"}
            aria-live={toast.variant === "error" ? "assertive" : "polite"}
          >
            <span><Icon name={toast.variant === "error" ? "close" : "check"} size={16} /></span>
            {toast.message}
          </div>
        )}
      </ThemeContext.Provider>
    </ToastContext.Provider>
  );
}
