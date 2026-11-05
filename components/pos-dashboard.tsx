"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createOrder as createOrderRequest, getOrders as getOrdersRequest } from "@/services/api";
import { formatCurrency } from "@/services/orders";
import type { Order } from "@/types/pos";
import { Button } from "@/components/ui/button";
import { Input, SearchInput, Select } from "@/components/ui/fields";
import { Icon, type IconName } from "@/components/ui/icon";
import { Modal } from "@/components/ui/modal";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { AppBar } from "@/components/layout/app-bar";
import { Sidebar, type NavigationItem } from "@/components/layout/sidebar";

export default function PosDashboard() {
  const [transactions, setTransactions] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All orders");
  const [period, setPeriod] = useState("Last 7 days");
  const [isOrderOpen, setIsOrderOpen] = useState(false);
  const [activePage, setActivePage] =
    useState<NavigationItem["name"]>("Overview");
  const router = useRouter();
  const { notify } = useToast();

  const filteredTransactions = useMemo(() => {
    const query = search.trim().toLowerCase();
    return transactions.filter((transaction) => {
      const matchesSearch =
        !query ||
        transaction.id.toLowerCase().includes(query) ||
        transaction.customer.toLowerCase().includes(query);
      const matchesStatus =
        statusFilter === "All orders" || transaction.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [search, statusFilter, transactions]);

  useEffect(() => {
    let cancelled = false;

    getOrdersRequest()
      .then((orders) => {
        if (!cancelled) setTransactions(orders);
      })
      .catch((error: Error) => {
        if (!cancelled) notify(error.message);
      })
      .finally(() => {
        if (!cancelled) setLoadingOrders(false);
      });

    return () => {
      cancelled = true;
    };
  }, [notify]);

  function exportOrders() {
    const header = "Order,Customer,Date,Items,Amount,Payment,Status";
    const rows = filteredTransactions.map((order) =>
      [order.id, order.customer, order.date, order.items, order.amount, order.payment, order.status]
        .map((value) => `"${String(value).replaceAll('"', '""')}"`)
        .join(","),
    );
    const file = new Blob([[header, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = "marketly-orders.csv";
    link.click();
    URL.revokeObjectURL(url);
    notify("Your orders have been exported.");
  }

  async function createOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const customer = String(form.get("customer")).trim();
    const amount = Number(form.get("amount"));
    const paymentValue = form.get("payment");

    if (!customer || !Number.isFinite(amount) || amount <= 0) {
      notify("Enter a customer name and a valid order total.");
      return;
    }

    if (
      paymentValue !== "UPI" &&
      paymentValue !== "Card" &&
      paymentValue !== "Cash"
    ) {
      notify("Select a valid payment method.");
      return;
    }

    try {
      const order = await createOrderRequest({
        customer,
        amount,
        payment: paymentValue,
      });
      setTransactions((current) => [order, ...current]);
      setIsOrderOpen(false);
      formElement.reset();
      notify(`Order for ${customer} has been created.`);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not create the order.");
    }
  }

  function navigateTo(item: NavigationItem) {
    if (item.target.startsWith("/")) {
      router.push(item.target);
      return;
    }
    setActivePage(item.name);
    document
      .querySelector(item.target)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="app-shell">
      <Sidebar activePage={activePage} onNavigate={navigateTo} />

      <main className="main-content" id="overview">
        <AppBar activePage={activePage} />

        <div className="dashboard-content">
          <section className="welcome-row">
            <div>
              <div className="eyebrow"><span className="live-dot" /> TUESDAY, OCTOBER 13, 2026</div>
              <h1>Good morning, Neha <span className="wave">✳</span></h1>
              <p className="welcome-subtitle">Here’s what’s happening at your store today.</p>
            </div>
            <Button onClick={() => setIsOrderOpen(true)}>
              <Icon name="plus" size={18} /> <span>New order</span>
            </Button>
          </section>

          <section className="metrics-grid" aria-label="Store performance">
            <MetricCard label="Total revenue" value="₹48,290" change="+12.8%" icon="wallet" iconClass="green" detail="vs. last week" />
            <MetricCard label="Total orders" value="128" change="+8.2%" icon="cart" iconClass="blue" detail="vs. last week" />
            <MetricCard label="Average order value" value="₹377" change="+4.6%" icon="activity" iconClass="amber" detail="vs. last week" />
            <MetricCard label="Returning customers" value="32.4%" change="+2.1%" icon="users" iconClass="purple" detail="vs. last week" />
          </section>

          <section className="overview-grid">
            <article className="panel revenue-panel" id="reports">
              <div className="panel-heading">
                <div>
                  <div className="section-kicker">YOUR PERFORMANCE</div>
                  <h2>Revenue over time</h2>
                </div>
                <Select className="select-wrap" value={period} onChange={(event) => setPeriod(event.target.value)}>
                  <span className="sr-only">Chart date range</span>
                  <option>Last 7 days</option><option>Last 30 days</option>
                </Select>
              </div>
              <div className="chart-total"><strong>{period === "Last 7 days" ? "₹48,290" : "₹1,84,620"}</strong><span><Icon name="arrow-right" size={14} /> 12.8%</span></div>
              <div className="chart-caption">Revenue <span>·</span> {period === "Last 7 days" ? "Oct 7 – Oct 13" : "Sep 14 – Oct 13"}</div>
              <div className="chart-wrap">
                <div className="chart-y-labels"><span>₹15k</span><span>₹10k</span><span>₹5k</span><span>₹0</span></div>
                <svg className="revenue-chart" viewBox="0 0 700 200" preserveAspectRatio="none" role="img" aria-label="Revenue rises through the week with a peak on Sunday">
                  <defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#346f57" stopOpacity=".19" /><stop offset="100%" stopColor="#346f57" stopOpacity="0" /></linearGradient></defs>
                  {[20, 73, 126, 179].map((y) => <line key={y} x1="0" y1={y} x2="700" y2={y} className="chart-gridline" />)}
                  <path d={period === "Last 7 days" ? "M0 142 C35 131 48 144 90 120 S150 122 190 103 S250 121 290 94 S345 107 390 77 S448 104 488 62 S545 78 584 44 S643 66 700 22 L700 180 L0 180 Z" : "M0 142 C40 128 56 136 100 112 S158 133 205 96 S275 119 315 83 S378 96 420 64 S485 84 530 48 S600 64 640 36 S675 44 700 18 L700 180 L0 180 Z"} fill="url(#chartFill)" />
                  <path d={period === "Last 7 days" ? "M0 142 C35 131 48 144 90 120 S150 122 190 103 S250 121 290 94 S345 107 390 77 S448 104 488 62 S545 78 584 44 S643 66 700 22" : "M0 142 C40 128 56 136 100 112 S158 133 205 96 S275 119 315 83 S378 96 420 64 S485 84 530 48 S600 64 640 36 S675 44 700 18"} className="chart-line" />
                  <circle cx="700" cy={period === "Last 7 days" ? "22" : "18"} r="5" className="chart-last-point" />
                </svg>
              </div>
              <div className="chart-x-labels">{(period === "Last 7 days" ? ["Oct 7", "Oct 8", "Oct 9", "Oct 10", "Oct 11", "Oct 12", "Oct 13"] : ["Sep 14", "Sep 19", "Sep 24", "Sep 29", "Oct 4", "Oct 9", "Oct 13"]).map((day) => <span key={day}>{day}</span>)}</div>
              <div className="chart-footer"><span><i className="legend-dot" /> Revenue</span><span className="chart-footnote">Compared to previous period</span></div>
            </article>

            <article className="panel highlights-panel">
              <div className="panel-heading">
                <div><div className="section-kicker">AT A GLANCE</div><h2>Today’s highlights</h2></div>
                <Button variant="plain" className="icon-button subtle-icon" aria-label="More highlights" onClick={() => notify("Showing today’s store highlights.")}><Icon name="more" /></Button>
              </div>
              <div className="highlight-hero">
                <div className="highlight-icon"><Icon name="activity" size={20} /></div>
                <div><span>Sales today</span><strong>₹12,840</strong><small><span className="positive-text">↑ 18.6%</span> vs. yesterday</small></div>
                <div className="mini-bars" aria-hidden="true">{[25, 38, 30, 54, 43, 67, 49, 80, 60, 92].map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}</div>
              </div>
              <div className="highlight-list">
                <div className="highlight-row"><span className="highlight-row-icon lavender-bg"><Icon name="cart" size={16} /></span><span>Orders completed</span><strong>24</strong><span className="highlight-note">today</span></div>
                <div className="highlight-row"><span className="highlight-row-icon peach-bg"><Icon name="clock" size={16} /></span><span>Awaiting payment</span><strong>3</strong><span className="highlight-note">orders</span></div>
                <div className="highlight-row"><span className="highlight-row-icon mint-bg"><Icon name="users" size={16} /></span><span>New customers</span><strong>8</strong><span className="highlight-note">this week</span></div>
              </div>
              <Button variant="plain" className="text-link" onClick={() => notify("Your full report is being prepared.")}>View daily report <Icon name="arrow-right" size={15} /></Button>
            </article>
          </section>

          <section className="panel transactions-panel" id="orders">
            <div className="transactions-heading">
              <div><div className="section-kicker">KEEP AN EYE ON THINGS</div><h2>Recent orders <span className="orders-count">{transactions.length}</span></h2></div>
              <div className="table-actions">
                <SearchInput aria-label="Search orders" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search orders..." />
                <Select className="filter-select" aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All orders</option><option>Completed</option><option>Pending</option><option>Refunded</option></Select>
                <Button variant="secondary" className="export-button" onClick={exportOrders}><Icon name="download" size={16} /><span>Export</span></Button>
              </div>
            </div>
            <div className="table-scroll">
              <Table minWidth={760}>
                <TableHead><TableRow><TableHeader>ORDER</TableHeader><TableHeader>CUSTOMER</TableHeader><TableHeader>DATE &amp; TIME</TableHeader><TableHeader>ITEMS</TableHeader><TableHeader>AMOUNT</TableHeader><TableHeader>PAYMENT</TableHeader><TableHeader>STATUS</TableHeader><TableHeader aria-label="Order actions" /></TableRow></TableHead>
                <TableBody>
                  {filteredTransactions.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell><span className="order-id">{order.id}</span></TableCell>
                      <TableCell><div className="customer-cell"><span className={`customer-avatar ${order.color}`}>{order.initials}</span><span className="customer-name">{order.customer}</span></div></TableCell>
                      <TableCell className="date-cell">{order.date}</TableCell>
                      <TableCell className="items-cell">{order.items} {order.items === 1 ? "item" : "items"}</TableCell>
                      <TableCell className="amount-cell">{formatCurrency(order.amount)}</TableCell>
                      <TableCell><span className="payment-cell"><span className={`payment-dot payment-${order.payment.toLowerCase()}`} />{order.payment}</span></TableCell>
                      <TableCell><span className={`status-pill status-${order.status.toLowerCase()}`}><i />{order.status}</span></TableCell>
                      <TableCell><Button variant="plain" className="icon-button row-more" aria-label={`More options for ${order.id}`} onClick={() => notify(`${order.id} · ${order.customer} · ${formatCurrency(order.amount)}`)}><Icon name="more" size={17} /></Button></TableCell>
                    </TableRow>
                  ))}
                  {filteredTransactions.length === 0 && <TableRow><TableCell className="empty-state" colSpan={8}>{loadingOrders ? "Loading orders..." : "No orders match your search. Try another name or order number."}</TableCell></TableRow>}
                </TableBody>
              </Table>
            </div>
            <div className="table-footer"><span>Showing <strong>{filteredTransactions.length ? 1 : 0}–{filteredTransactions.length}</strong> of <strong>{filteredTransactions.length}</strong> orders</span><div className="pagination"><button className="pagination-button" aria-label="Previous page" disabled><Icon name="arrow-left" size={15} /></button><button className="page-number is-current">1</button><button className="pagination-button" aria-label="Next page" disabled><Icon name="arrow-right" size={15} /></button></div></div>
          </section>

          <footer className="dashboard-footer"><span>© 2026 Marketly POS</span><span><i className="footer-status-dot" /> All systems operational</span><button onClick={() => notify("You’re running the latest version.")}>What’s new <Icon name="arrow-right" size={13} /></button></footer>
        </div>
      </main>

      {isOrderOpen && (
        <Modal title="Create a new order" description="Add an order to today’s sales." onClose={() => setIsOrderOpen(false)}>
          <form onSubmit={createOrder}>
            <label className="form-field"><span>Customer name</span><Input name="customer" placeholder="e.g. Aditi Rao" autoFocus required /></label>
            <label className="form-field"><span>Order total</span><div className="input-with-prefix"><span>₹</span><Input name="amount" type="number" min="1" step="1" placeholder="0" required /></div></label>
            <label className="form-field"><span>Payment method</span><Select name="payment" defaultValue="UPI"><option>UPI</option><option>Card</option><option>Cash</option></Select></label>
            <div className="modal-actions"><Button variant="secondary" onClick={() => setIsOrderOpen(false)}>Cancel</Button><Button type="submit"><Icon name="plus" size={16} /> Create order</Button></div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function MetricCard({
  label,
  value,
  change,
  detail,
  icon,
  iconClass,
}: {
  label: string;
  value: string;
  change: string;
  detail: string;
  icon: IconName;
  iconClass: string;
}) {
  return (
    <article className="metric-card">
      <div className={`metric-icon ${iconClass}`}><Icon name={icon} size={18} /></div>
      <span className="metric-label">{label}</span>
      <strong className="metric-value">{value}</strong>
      <div className="metric-bottom"><span className="metric-change"><Icon name="arrow-right" size={12} />{change}</span><span>{detail}</span></div>
    </article>
  );
}
