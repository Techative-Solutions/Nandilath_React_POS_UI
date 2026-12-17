
"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { usePathname } from "next/navigation";

import {
  ThemeContext,
  ToastContext,
  type AppTheme,
  PENDING_TOAST_STORAGE_KEY,
} from "@/hooks/use-toast";

import { Icon } from "@/components/ui/icon";

const themes: AppTheme[] = ["light", "dark", "ocean", "violet"];

// Handles route changes separately inside Suspense.
function ToastRouteWatcher({
  notify,
}: {
  notify: (message: string, variant?: "success" | "error") => void;
}) {
  const pathname = usePathname();

  useEffect(() => {
    const pendingToast = window.sessionStorage.getItem(
      PENDING_TOAST_STORAGE_KEY
    );

    if (!pendingToast) return;

    window.sessionStorage.removeItem(PENDING_TOAST_STORAGE_KEY);

    notify(pendingToast, "success");
  }, [pathname, notify]);

  return null;
}

export function ToastProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [toast, setToast] = useState<{
    message: string;
    variant: "success" | "error";
  } | null>(null);

  const [theme, setThemeState] = useState<AppTheme>("light");

  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Toast notification
  const notify = useCallback(
    (
      message: string,
      variant: "success" | "error" = "success"
    ) => {
      if (timeout.current) {
        clearTimeout(timeout.current);
      }

      setToast({ message, variant });

      timeout.current = setTimeout(() => {
        setToast(null);
        timeout.current = null;
      }, 3200);
    },
    []
  );

  // Clear timeout when component unmounts.
  useEffect(() => {
    return () => {
      if (timeout.current) {
        clearTimeout(timeout.current);
      }
    };
  }, []);

  // Load saved theme.
  useEffect(() => {
    const savedTheme = window.localStorage.getItem("marketly-theme");

    const preferredTheme: AppTheme = window.matchMedia(
      "(prefers-color-scheme: dark)"
    ).matches
      ? "dark"
      : "light";

    const initialTheme =
      themes.find((option) => option === savedTheme) ??
      preferredTheme;

    setThemeState(initialTheme);

    document.documentElement.dataset.theme = initialTheme;
  }, []);

  // Change theme.
  const setTheme = useCallback((nextTheme: AppTheme) => {
    document.documentElement.dataset.theme = nextTheme;

    window.localStorage.setItem("marketly-theme", nextTheme);

    setThemeState(nextTheme);
  }, []);

  return (
    <ToastContext.Provider value={{ notify }}>
      <ThemeContext.Provider value={{ theme, setTheme }}>

        {/* Isolate usePathname inside Suspense */}
        <Suspense fallback={null}>
          <ToastRouteWatcher notify={notify} />
        </Suspense>

        {children}

        {/* Toast notification UI */}
        {toast && (
          <div
            className={`toast-message toast-${toast.variant}`}
            role={toast.variant === "error" ? "alert" : "status"}
            aria-live={
              toast.variant === "error" ? "assertive" : "polite"
            }
          >
            <span>
              <Icon
                name={
                  toast.variant === "error"
                    ? "close"
                    : "check"
                }
                size={16}
              />
            </span>

            {toast.message}
          </div>
        )}

      </ThemeContext.Provider>
    </ToastContext.Provider>
  );
}
