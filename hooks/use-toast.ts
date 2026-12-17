"use client";

import { createContext, useContext } from "react";

export const PENDING_TOAST_STORAGE_KEY = "gmart-pending-toast";

export type ToastVariant = "success" | "error" | "warning";

export type ToastContextValue = {
  notify: (message: string, variant?: ToastVariant) => void;
};

export type AppTheme =
  | "light"
  | "dark"
  | "ocean"
  | "violet"
  | "rose"
  | "amber"
  | "teal"
  | "slate";

export const ToastContext = createContext<ToastContextValue | null>(null);
export const ThemeContext = createContext<{
  theme: AppTheme;
  setTheme: (theme: AppTheme) => void;
} | null>(null);

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast must be used within ToastProvider.");
  }

  return context;
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme must be used within ToastProvider.");
  }

  return context;
}
