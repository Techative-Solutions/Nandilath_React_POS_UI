"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon, type IconName } from "@/components/ui/icon";
import { useToast } from "@/hooks/use-toast";
import { getUserInitials, useCurrentUser } from "@/hooks/use-current-user";
import { APP_ROUTES, TRANSACTION_ENTRY_ROUTES } from "@/constants/app-routes";

export const navigationItems = [
  { name: "Overview", icon: "grid", target: APP_ROUTES.anchors.overview },
  { name: "Sales Order", icon: "cart", target: TRANSACTION_ENTRY_ROUTES["sales-order"] },
  { name: "Sale Invoice", icon: "receipt", target: TRANSACTION_ENTRY_ROUTES.invoice },
  { name: "Cash Bill", icon: "receipt", target: TRANSACTION_ENTRY_ROUTES["cash-bill"] },
  { name: "Payment", icon: "wallet", target: TRANSACTION_ENTRY_ROUTES["incoming-payment"] },
  { name: "AR Credit Note", icon: "rotate", target: TRANSACTION_ENTRY_ROUTES["ar-credit-note"] },
  { name: "GRPO", icon: "package", target: TRANSACTION_ENTRY_ROUTES.grpo },
  { name: "Goods Return", icon: "rotate", target: TRANSACTION_ENTRY_ROUTES["goods-return"] },
  { name: "AP Invoice", icon: "receipt", target: TRANSACTION_ENTRY_ROUTES["ap-invoice"] },
  { name: "AP Credit Note", icon: "rotate", target: TRANSACTION_ENTRY_ROUTES["ap-credit-note"] },
  { name: "Stock Transfer", icon: "package", target: TRANSACTION_ENTRY_ROUTES["stock-transfer"] },
  { name: "Goods Receipt", icon: "package", target: TRANSACTION_ENTRY_ROUTES["goods-receipt"] },
  { name: "Damage Stock", icon: "activity", target: TRANSACTION_ENTRY_ROUTES["damage-stock"] },
  { name: "Deposit", icon: "wallet", target: TRANSACTION_ENTRY_ROUTES.deposit },
  { name: "Sales Quotation", icon: "clipboard", target: TRANSACTION_ENTRY_ROUTES["sales-quotation"] },
  { name: "Inventory Count", icon: "grid", target: TRANSACTION_ENTRY_ROUTES["inventory-count"] },
  { name: "Reports", icon: "chart", target: APP_ROUTES.reports },
  { name: "Sales Return", icon: "rotate", target: TRANSACTION_ENTRY_ROUTES["sales-return"] },
] as const satisfies ReadonlyArray<{
  name: string;
  icon: IconName;
  target: string;
}>;

export type NavigationItem = (typeof navigationItems)[number];

type SidebarProps = {
  activePage: string;
  onNavigate: (item: NavigationItem) => void;
};

export function Sidebar({ activePage, onNavigate }: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { notify } = useToast();
  const { userName, error: userError } = useCurrentUser();
  const profileName = userName || (userError ? "Profile unavailable" : "Loading...");
  const profileInitials = getUserInitials(userName);

  return (
    <>
      <aside className={`sidebar ${isCollapsed ? "is-collapsed" : ""}`}>
        <div className="sidebar-header">
          <a className="brand" href={APP_ROUTES.anchors.overview} aria-label="Nandilath G-Mart home">
            <span className="brand-mark"><Icon name="shop" size={21} /></span>
            <span className="brand-name">Nandilath <span>G-Mart</span></span>
          </a>
          <Button
            variant="plain"
            className="sidebar-toggle"
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!isCollapsed}
            aria-controls="main-navigation"
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setIsCollapsed((collapsed) => !collapsed)}
          >
            <Icon name={isCollapsed ? "chevron-right" : "chevron-left"} size={16} />
          </Button>
        </div>

        <div className="store-switcher">
          <div className="store-avatar">M</div>
          <div className="store-copy">
            <span>YOUR STORE</span>
            <strong>Marketly Goods</strong>
          </div>
          <Icon name="chevron-down" size={16} />
        </div>

        <div className="nav-label">WORKSPACE</div>
        <nav className="main-nav" id="main-navigation" aria-label="Main navigation">
          {navigationItems.map((item) => (
            <a
              className={`nav-link ${activePage === item.name ? "is-active" : ""}`}
              href={item.target}
              key={item.name}
              aria-label={item.name}
              title={isCollapsed ? item.name : undefined}
              onClick={(event) => {
                event.preventDefault();
                onNavigate(item);
              }}
            >
              <Icon name={item.icon} size={18} />
              <span>{item.name}</span>
            </a>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="upgrade-card">
            <span className="upgrade-icon"><Icon name="spark" size={17} /></span>
            <strong>Make more of Marketly</strong>
            <p>Unlock insights to grow your business.</p>
            <Button
              variant="plain"
              className="upgrade-button"
              onClick={() => notify("You’re already on the list for Marketly Pro.")}
            >
              Explore Pro <Icon name="arrow-right" size={14} />
            </Button>
          </div>
          <a
            className="nav-link utility-link"
            aria-label="Help & support"
            title={isCollapsed ? "Help & support" : undefined}
            href="#help"
            onClick={(event) => {
              event.preventDefault();
              notify("Our support team is here to help.");
            }}
          >
            <Icon name="help" size={18} /><span>Help &amp; support</span>
          </a>
          <a
            className="nav-link utility-link"
            aria-label="Settings"
            title={isCollapsed ? "Settings" : undefined}
            href="#settings"
            onClick={(event) => {
              event.preventDefault();
              notify("Store settings are coming soon.");
            }}
          >
            <Icon name="settings" size={18} /><span>Settings</span>
          </a>
          <div className="sidebar-profile">
            <div className="profile-avatar">{profileInitials}</div>
            <div className="profile-copy">
              <strong>{profileName}</strong>
              <span>{userError ? "Signed-in account" : "Signed in"}</span>
            </div>
            <Button
              variant="plain"
              className="icon-button profile-more"
              aria-label="Account options"
              onClick={() =>
                notify(
                  userName
                    ? `Signed in as ${userName}.`
                    : userError ?? "Loading signed-in account.",
                )
              }
            >
              <Icon name="more" />
            </Button>
          </div>
        </div>
      </aside>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {navigationItems.map((item) => (
          <a
            key={item.name}
            href={item.target}
            onClick={(event) => {
              event.preventDefault();
              onNavigate(item);
            }}
            className={activePage === item.name ? "is-active" : ""}
            aria-label={item.name}
          >
            <Icon name={item.icon} size={20} />
            <span>{item.name}</span>
          </a>
        ))}
      </nav>
    </>
  );
}
