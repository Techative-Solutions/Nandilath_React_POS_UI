"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { APP_ROUTES } from "@/constants/app-routes";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { useTheme, useToast, type AppTheme } from "@/hooks/use-toast";
import { getUserInitials, useCurrentUser } from "@/hooks/use-current-user";
import type { NavigationItem } from "@/components/layout/sidebar";
import { Modal } from "@/components/ui/modal";
import { logout } from "@/services/api";

const themeOptions: { id: AppTheme; label: string; description: string }[] = [
  { id: "light", label: "Mint", description: "Fresh green accents" },
  { id: "dark", label: "Dark", description: "Easy on the eyes" },
  { id: "ocean", label: "Ocean", description: "Cool blue accents" },
  { id: "violet", label: "Violet", description: "Soft purple accents" },
  { id: "rose", label: "Rose", description: "Warm pink accents" },
  { id: "amber", label: "Amber", description: "Golden warm accents" },
  { id: "teal", label: "Teal", description: "Calm teal accents" },
  { id: "slate", label: "Slate", description: "Modern neutral accents" },
];

export function AppBar({
  activePage,
  title,
  hideBreadcrumbPrefix = false,
}: {
  activePage: string;
  title?: string;
  hideBreadcrumbPrefix?: boolean;
}) {
  const router = useRouter();
  const { notify } = useToast();
  const { theme, setTheme } = useTheme();
  const { userName } = useCurrentUser();
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const activeTheme = themeOptions.find((option) => option.id === theme) ?? themeOptions[0];

  async function confirmLogout() {
    setLoggingOut(true);
    try {
      await logout();
      router.replace(APP_ROUTES.login);
      router.refresh();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not log out.");
      setLoggingOut(false);
    }
  }

  return (
    <>
      <header className="topbar">
        {hideBreadcrumbPrefix ? (
          <div className="topbar-screen-title">
            <span className="topbar-screen-dot" aria-hidden="true" />
            <h1>{title ?? activePage}</h1>
          </div>
        ) : (
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-slash">/</span>
            <strong>{title ?? activePage}</strong>
          </div>
        )}
        <div className="topbar-actions">
          <Button
            variant="secondary"
            className="topbar-date"
            onClick={() => notify("Showing data for today, October 13, 2026.")}
          >
            <Icon name="calendar" size={16} />
            <span>Oct 13, 2026</span>
            <Icon name="chevron-down" size={14} />
          </Button>
          <Button
            variant="plain"
            className="icon-button notification-button"
            aria-label="Notifications"
            onClick={() => notify("You’re all caught up!")}
          >
            <Icon name="bell" size={18} />
            <span className="notification-dot" />
          </Button>
          <div className="theme-picker">
            <Button
              variant="secondary"
              className="theme-toggle"
              aria-label="Choose appearance"
              aria-expanded={themeMenuOpen}
              aria-haspopup="true"
              onClick={() => setThemeMenuOpen((open) => !open)}
            >
              <Icon name={theme === "dark" ? "moon" : "sun"} size={16} />
              <span>{activeTheme.label}</span>
              <Icon name="chevron-down" size={13} />
            </Button>
            {themeMenuOpen && (
              <div className="theme-menu" role="menu" aria-label="Application color theme">
                <span className="theme-menu-title">APPEARANCE</span>
                {themeOptions.map((option) => (
                  <button
                    className={`theme-option ${theme === option.id ? "is-selected" : ""}`}
                    key={option.id}
                    role="menuitemradio"
                    aria-checked={theme === option.id}
                    onClick={() => {
                      setTheme(option.id);
                      setThemeMenuOpen(false);
                    }}
                  >
                    <span className={`theme-swatch swatch-${option.id}`} />
                    <span className="theme-option-copy">
                      <strong>{option.label}</strong>
                      <small>{option.description}</small>
                    </span>
                    {theme === option.id && <Icon name="check" size={16} />}
                  </button>
                ))}
              </div>
            )}
          </div>
          <Button
            variant="secondary"
            className="topbar-logout"
            onClick={() => setLogoutOpen(true)}
          >
            Log out
          </Button>
          <button
            className="mobile-profile profile-avatar"
            aria-label={userName ? `Profile: ${userName}` : "Profile"}
            title={userName || "Loading profile"}
          >
            {getUserInitials(userName)}
          </button>
        </div>
      </header>
      {logoutOpen && (
        <Modal
          title="Log out?"
          description="Are you sure you want to end your session?"
          icon="shop"
          onClose={() => setLogoutOpen(false)}
        >
          <div className="modal-actions">
            <Button
              variant="secondary"
              disabled={loggingOut}
              onClick={() => setLogoutOpen(false)}
            >
              No, stay
            </Button>
            <Button disabled={loggingOut} onClick={confirmLogout}>
              {loggingOut ? "Logging out..." : "Yes, log out"}
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
