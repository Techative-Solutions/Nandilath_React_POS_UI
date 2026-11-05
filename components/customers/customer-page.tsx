"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AppBar } from "@/components/layout/app-bar";
import {
  Sidebar,
  type NavigationItem,
} from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { Input, SearchInput } from "@/components/ui/fields";
import { Icon } from "@/components/ui/icon";
import { Modal } from "@/components/ui/modal";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { createCustomer, getCustomers } from "@/services/api";
import { formatCurrency } from "@/services/orders";
import type { CreateCustomerInput, Customer } from "@/types/pos";
import { useToast } from "@/hooks/use-toast";
import { APP_ROUTES } from "@/constants/app-routes";

export default function CustomerPage({ mode = "list" }: { mode?: "list" | "create" }) {
  const isCreatePage = mode === "create";
  const activePage = "Customers";
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const { notify } = useToast();
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;

    getCustomers()
      .then((data) => {
        if (!cancelled) setCustomers(data);
      })
      .catch((error: Error) => {
        if (!cancelled) notify(error.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [notify]);

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return customers;
    return customers.filter((customer) =>
      [customer.name, customer.phone, customer.email, customer.id].some((value) =>
        value.toLowerCase().includes(query),
      ),
    );
  }, [customers, search]);

  function navigateTo(item: NavigationItem) {
    if (item.target.startsWith("/")) {
      router.push(item.target);
      return;
    }
    router.push(APP_ROUTES.dashboard);
  }

  async function submitCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const input: CreateCustomerInput = {
      name: String(form.get("name") ?? "").trim(),
      phone: String(form.get("phone") ?? "").trim(),
      email: String(form.get("email") ?? "").trim(),
      notes: String(form.get("notes") ?? "").trim(),
    };

    try {
      const customer = await createCustomer(input);
      setCustomers((current) => [customer, ...current]);
      setFormOpen(false);
      formElement.reset();
      notify(`${customer.name} has been added to your customers.`);
      if (isCreatePage) router.push(APP_ROUTES.customers);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not create customer.");
    }
  }

  return (
    <div className="app-shell">
      <Sidebar activePage={activePage} onNavigate={navigateTo} />
      <main className="main-content" id="customers">
        <AppBar activePage={activePage} title={isCreatePage ? "Add a customer" : undefined} />
        <div className={`dashboard-content customer-content ${isCreatePage ? "transaction-entry-content" : ""}`}>
          {!isCreatePage && <section className="customer-welcome">
            <div>
              <div className="eyebrow"><span className="live-dot" /> YOUR COMMUNITY</div>
              <h1>Customers</h1>
              <p className="welcome-subtitle">Get to know the people who keep your store growing.</p>
            </div>
            <Button onClick={() => router.push(APP_ROUTES.newCustomer)}>
              <Icon name="plus" size={18} /> Add customer
            </Button>
          </section>}

          {!isCreatePage && <>
          <section className="customer-summary-grid" aria-label="Customer summary">
            <article className="customer-summary-card">
              <span className="customer-summary-icon mint-bg"><Icon name="users" size={18} /></span>
              <span>Total customers</span>
              <strong>{customers.length}</strong>
            </article>
            <article className="customer-summary-card">
              <span className="customer-summary-icon lavender-bg"><Icon name="cart" size={18} /></span>
              <span>Orders from customers</span>
              <strong>{customers.reduce((total, customer) => total + customer.orders, 0)}</strong>
            </article>
            <article className="customer-summary-card">
              <span className="customer-summary-icon peach-bg"><Icon name="wallet" size={18} /></span>
              <span>Customer lifetime sales</span>
              <strong>{formatCurrency(customers.reduce((total, customer) => total + customer.totalSpent, 0))}</strong>
            </article>
          </section>

          <section className="panel customer-list-panel">
            <div className="customer-list-heading">
              <div>
                <div className="section-kicker">YOUR CUSTOMER LIST</div>
                <h2>All customers <span className="orders-count">{filteredCustomers.length}</span></h2>
              </div>
              <SearchInput
                aria-label="Search customers"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, phone or email..."
                className="customer-search"
              />
            </div>
            <div className="table-scroll">
              <Table minWidth={700}>
                <TableHead>
                  <TableRow>
                    <TableHeader>CUSTOMER</TableHeader>
                    <TableHeader>PHONE</TableHeader>
                    <TableHeader>JOINED</TableHeader>
                    <TableHeader>ORDERS</TableHeader>
                    <TableHeader>TOTAL SPENT</TableHeader>
                    <TableHeader aria-label="View customer" />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredCustomers.map((customer) => (
                    <TableRow
                      key={customer.id}
                    >
                      <TableCell>
                        <div className="customer-cell">
                          <span className="customer-avatar mint">{getInitials(customer.name)}</span>
                          <span className="customer-profile-cell">
                            <strong>{customer.name}</strong>
                            <span>{customer.email}</span>
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="date-cell">{customer.phone}</TableCell>
                      <TableCell className="date-cell">{customer.joinedAt}</TableCell>
                      <TableCell className="items-cell">{customer.orders}</TableCell>
                      <TableCell className="amount-cell">{formatCurrency(customer.totalSpent)}</TableCell>
                      <TableCell>
                        <Button
                          variant="plain"
                          className="icon-button row-more"
                          aria-label={`View ${customer.name}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedCustomer(customer);
                          }}
                        >
                          <Icon name="arrow-right" size={16} />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredCustomers.length === 0 && (
                    <TableRow>
                      <TableCell className="empty-state" colSpan={6}>
                        {loading ? "Loading customers..." : "No customers found. Try a different search or add a customer."}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </section>
          </>}

      {(formOpen || isCreatePage) && (
        <Modal
          title="Add a customer"
          description="Save their details to your customer list."
          icon="users"
          backdropClassName={isCreatePage ? "transaction-entry-backdrop" : ""}
          onClose={() => isCreatePage ? router.push(APP_ROUTES.customers) : setFormOpen(false)}
        >
          <form className="customer-form" onSubmit={submitCustomer}>
            <label className="form-field">
              <span>Full name</span>
              <Input name="name" placeholder="e.g. Aditi Rao" minLength={2} maxLength={80} autoComplete="name" required />
            </label>
            <label className="form-field">
              <span>Phone number</span>
              <Input name="phone" type="tel" placeholder="+91 98765 43210" autoComplete="tel" required />
            </label>
            <label className="form-field">
              <span>Email address</span>
              <Input name="email" type="email" placeholder="aditi@example.com" autoComplete="email" required />
            </label>
            <label className="form-field">
              <span>Notes <small>(optional)</small></span>
              <textarea name="notes" placeholder="Preferences or helpful details..." rows={3} maxLength={500} />
            </label>
            <div className="modal-actions">
              <Button type="button" variant="secondary" onClick={() => isCreatePage ? router.push(APP_ROUTES.customers) : setFormOpen(false)}>Cancel</Button>
              <Button type="submit"><Icon name="plus" size={16} /> Save customer</Button>
            </div>
          </form>
        </Modal>
      )}
        </div>
      </main>

      {selectedCustomer && (
        <Modal
          title="Customer profile"
          description={selectedCustomer.id}
          icon="users"
          onClose={() => setSelectedCustomer(null)}
        >
          <div className="customer-detail">
            <div className="customer-detail-hero">
              <span className="customer-detail-avatar">{getInitials(selectedCustomer.name)}</span>
              <div><h3>{selectedCustomer.name}</h3><span>Customer since {selectedCustomer.joinedAt}</span></div>
            </div>
            <div className="customer-detail-stats">
              <div><span>Total orders</span><strong>{selectedCustomer.orders}</strong></div>
              <div><span>Total spent</span><strong>{formatCurrency(selectedCustomer.totalSpent)}</strong></div>
            </div>
            <div className="customer-contact-list">
              <div><Icon name="phone" size={16} /><span>{selectedCustomer.phone}</span></div>
              <div><Icon name="mail" size={16} /><span>{selectedCustomer.email}</span></div>
            </div>
            {selectedCustomer.notes && (
              <div className="customer-notes"><span>NOTES</span><p>{selectedCustomer.notes}</p></div>
            )}
          </div>
          <div className="modal-actions customer-detail-actions">
            <Button variant="secondary" onClick={() => setSelectedCustomer(null)}>Close</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
