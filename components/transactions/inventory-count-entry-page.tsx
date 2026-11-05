"use client";

import { useRouter } from "next/navigation";
import { APP_ROUTES } from "@/constants/app-routes";
import { AppBar } from "@/components/layout/app-bar";
import { Sidebar, type NavigationItem } from "@/components/layout/sidebar";
import { useToast } from "@/hooks/use-toast";
import { createTransaction } from "@/services/api";
import { InventoryCountForm } from "@/components/transactions/inventory-count-form";
import type { CreateBusinessTransactionInput } from "@/types/pos";

export default function InventoryCountEntryPage() {
  const router = useRouter();
  const { notify } = useToast();
  const currentDate = new Date().toISOString().slice(0, 10);

  function navigateTo(item: NavigationItem) {
    if (item.target.startsWith("/")) router.push(item.target);
    else if (item.name === "Overview") router.push("/");
  }

  async function saveCount(input: CreateBusinessTransactionInput) {
    try {
      const count = await createTransaction("inventory-count", input);
      notify(`Inventory count ${count.id} added successfully.`);
      router.push(APP_ROUTES.inventoryCounts);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not save this inventory count.");
    }
  }

  return (
    <div className="app-shell">
      <Sidebar activePage="Inventory Count" onNavigate={navigateTo} />
      <main className="main-content">
        <AppBar activePage="Inventory Count" title="New Inventory Count" />
        <div className="dashboard-content report-content transaction-entry-content">
          <section className="panel inventory-count-entry-panel">
            <InventoryCountForm
              currentDate={currentDate}
              onCancel={() => router.push(APP_ROUTES.inventoryCounts)}
              onSave={saveCount}
            />
          </section>
        </div>
      </main>
    </div>
  );
}
