// "use client";

// import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
// import { usePathname } from "next/navigation";
// import { ThemeContext, ToastContext, type AppTheme } from "@/hooks/use-toast";
// import { PENDING_TOAST_STORAGE_KEY } from "@/hooks/use-toast";

// const themes: AppTheme[] = ["light", "dark", "ocean", "violet"];
// import { Icon } from "@/components/ui/icon";

// export function ToastProvider({ children }: { children: ReactNode }) {
//   const pathname = usePathname();
//   const [toast, setToast] = useState<{
//     message: string;
//     variant: "success" | "error";
//   } | null>(null);
//   const [theme, setThemeState] = useState<AppTheme>("light");
//   const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
//   const notify = useCallback((message: string, variant: "success" | "error" = "success") => {
//     if (timeout.current) clearTimeout(timeout.current);
//     setToast({ message, variant });
//     timeout.current = setTimeout(() => setToast(null), 3200);
//   }, []);

//   useEffect(
//     () => () => {
//       if (timeout.current) clearTimeout(timeout.current);
//     },
//     [],
//   );

//   useEffect(() => {
//     const pendingToast = window.sessionStorage.getItem(PENDING_TOAST_STORAGE_KEY);
//     if (!pendingToast) return;

//     window.sessionStorage.removeItem(PENDING_TOAST_STORAGE_KEY);
//     notify(pendingToast, "success");
//   }, [pathname, notify]);

//   useEffect(() => {
//     const savedTheme = window.localStorage.getItem("marketly-theme");
//     const preferredTheme: AppTheme = window.matchMedia("(prefers-color-scheme: dark)").matches
//       ? "dark"
//       : "light";
//     const initialTheme = themes.find((option) => option === savedTheme) ?? preferredTheme;

//     setThemeState(initialTheme);
//     document.documentElement.dataset.theme = initialTheme;
//   }, []);

//   const setTheme = useCallback((nextTheme: AppTheme) => {
//     document.documentElement.dataset.theme = nextTheme;
//     window.localStorage.setItem("marketly-theme", nextTheme);
//     setThemeState(nextTheme);
//   }, []);

//   return (
//     <ToastContext.Provider value={{ notify }}>
//       <ThemeContext.Provider value={{ theme, setTheme }}>
//         {children}
//         {toast && (
//           <div
//             className={`toast-message toast-${toast.variant}`}
//             role={toast.variant === "error" ? "alert" : "status"}
//             aria-live={toast.variant === "error" ? "assertive" : "polite"}
//           >
//             <span><Icon name={toast.variant === "error" ? "close" : "check"} size={16} /></span>
//             {toast.message}
//           </div>
//         )}
//       </ThemeContext.Provider>
//     </ToastContext.Provider>
//   );
// }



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
  type ToastVariant,
  PENDING_TOAST_STORAGE_KEY,
} from "@/hooks/use-toast";
import { Icon } from "@/components/ui/icon";

function formatToastMessage(rawMessage: string): string {
  const trimmed = rawMessage.trim();
  if (!trimmed.startsWith("{")) {
    return rawMessage;
  }

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    if (parsed.errors && typeof parsed.errors === "object" && parsed.errors !== null) {
      const messages = Object.values(parsed.errors as Record<string, unknown>)
        .flat()
        .filter((item): item is string => typeof item === "string" && item.trim().length > 0);
      if (messages.length > 0) {
        return messages.join(" ");
      }
    }
    if (typeof parsed.message === "string" && parsed.message.trim()) {
      return parsed.message;
    }
    if (typeof parsed.title === "string" && parsed.title.trim()) {
      return parsed.title;
    }
  } catch {
    return rawMessage;
  }

  return rawMessage;
}

const TOAST_TITLES: Record<ToastVariant, string> = {
  success: "Success",
  error: "Error",
  warning: "Warning",
};

const themes: AppTheme[] = ["light", "dark", "ocean", "violet"];

function ToastProviderContent({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  const [toast, setToast] = useState<{
    message: string;
    variant: ToastVariant;
  } | null>(null);

  const [theme, setThemeState] = useState<AppTheme>("light");

  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = useCallback(
    (message: string, variant: ToastVariant = "success") => {
      if (timeout.current) clearTimeout(timeout.current);

      setToast({ message: formatToastMessage(message), variant });

      const duration = variant === "error" ? 4800 : 3500;
      timeout.current = setTimeout(() => setToast(null), duration);
    },
    []
  );

  useEffect(
    () => () => {
      if (timeout.current) clearTimeout(timeout.current);
    },
    []
  );

  useEffect(() => {
    const pendingToast = window.sessionStorage.getItem(
      PENDING_TOAST_STORAGE_KEY
    );

    if (!pendingToast) return;

    window.sessionStorage.removeItem(PENDING_TOAST_STORAGE_KEY);
    notify(pendingToast, "success");
  }, [pathname, notify]);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("marketly-theme");

    const preferredTheme: AppTheme = window.matchMedia(
      "(prefers-color-scheme: dark)"
    ).matches
      ? "dark"
      : "light";

    const initialTheme =
      themes.find((option) => option === savedTheme) ?? preferredTheme;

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
            aria-live={
              toast.variant === "error" ? "assertive" : "polite"
            }
          >
            <span className="toast-icon" aria-hidden="true">
              <Icon
                name={
                  toast.variant === "error"
                    ? "close"
                    : toast.variant === "warning"
                      ? "help"
                      : "check"
                }
                size={16}
              />
            </span>
            <div className="toast-copy">
              <strong className="toast-title">{TOAST_TITLES[toast.variant]}</strong>
              <p className="toast-text">{toast.message}</p>
            </div>
            <button
              type="button"
              className="toast-dismiss"
              aria-label="Close notification"
              onClick={() => {
                if (timeout.current) clearTimeout(timeout.current);
                setToast(null);
              }}
            >
              <Icon name="close" size={14} />
            </button>
          </div>
        )}
      </ThemeContext.Provider>
    </ToastContext.Provider>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <ToastProviderContent>{children}</ToastProviderContent>
    </Suspense>
  );
}
