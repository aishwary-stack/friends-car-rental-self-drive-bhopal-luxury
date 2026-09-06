import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { CalendarDays, FileDown, RefreshCw, Search } from "lucide-react";
import { format } from "date-fns";

import { SiteHeader } from "@/components/SiteHeader";
import { LoginDialog } from "@/components/LoginDialog";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useLocalUser } from "@/lib/auth-store";
import { isAdminPhone } from "@/lib/admin-phones";
import {
  adminGetCustomer,
  adminListCustomers,
  type AdminCustomerRow,
  type AdminFilter,
} from "@/lib/admin.functions";
import { downloadCustomerPdf, type PdfCustomer } from "@/lib/customer-pdf";
import { readCustomerCache, writeCustomerCache } from "@/lib/admin-cache";
import { AdminLedger } from "@/components/AdminLedger";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [
      { title: "Admin — Friends Car Registrations" },
      {
        name: "description",
        content:
          "Internal admin console for Friends Car customer registrations and document verification.",
      },
      { property: "og:title", content: "Admin — Friends Car Registrations" },
      {
        property: "og:description",
        content: "Internal admin console for Friends Car registrations.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

const FILTERS: { key: AdminFilter; label: string }[] = [
  { key: "all", label: "All users" },
  { key: "registered", label: "Registered only" },
  { key: "uploaded", label: "Document uploaded" },
  { key: "verified", label: "Document verified" },
];

const STATE_LABEL: Record<AdminCustomerRow["state"], string> = {
  registered: "Registered",
  uploaded: "Docs uploaded",
  verified: "Verified",
};

function DatePick({
  value,
  onChange,
  label,
}: {
  value: Date | undefined;
  onChange: (d: Date | undefined) => void;
  label: string;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-xs font-semibold"
        >
          <CalendarDays size={14} strokeWidth={1.75} />
          {value ? format(value, "dd MMM yyyy") : label}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar mode="single" selected={value} onSelect={onChange} initialFocus />
      </PopoverContent>
    </Popover>
  );
}

/** Keeps the admin list instantly available when navigating back to /admin. */
let cachedRows: AdminCustomerRow[] | null = null;

function AdminPage() {
  const user = useLocalUser();
  const isAdmin = isAdminPhone(user?.phone);
  const [loginOpen, setLoginOpen] = useState(false);
  const [filter, setFilter] = useState<AdminFilter>("all");
  const [from, setFrom] = useState<Date | undefined>(undefined);
  const [to, setTo] = useState<Date | undefined>(undefined);
  const [rows, setRows] = useState<AdminCustomerRow[]>(() => cachedRows ?? []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [pdfFor, setPdfFor] = useState<string | null>(null);
  const [tab, setTab] = useState<"users" | "ledger">("users");

  const makePdf = async (row: AdminCustomerRow) => {
    if (!user) return;
    setPdfFor(row.id);
    setError(null);
    try {
      const detail = await adminGetCustomer({
        data: { adminPhone: user.phone, customerId: row.id },
      });
      if (!detail) throw new Error("Customer not found");
      await downloadCustomerPdf(detail as PdfCustomer);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPdfFor(null);
    }
  };

  const range = useMemo(() => {
    const start = from ? new Date(from) : undefined;
    if (start) start.setHours(0, 0, 0, 0);
    const end = to ? new Date(to) : undefined;
    if (end) end.setHours(23, 59, 59, 999);
    return { start, end };
  }, [from, to]);

  const visibleRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const digits = q.replace(/\D/g, "");
    return rows.filter((r) => {
      if (filter !== "all" && r.state !== filter) return false;
      const created = new Date(r.createdAt).getTime();
      if (range.start && created < range.start.getTime()) return false;
      if (range.end && created > range.end.getTime()) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        (digits ? r.phone.includes(digits) : r.phone.includes(q))
      );
    });
  }, [rows, search, filter, range]);

  const prefetchCustomer = (id: string) => {
    if (!user || readCustomerCache(id)) return;
    adminGetCustomer({ data: { adminPhone: user.phone, customerId: id } })
      .then((d) => d && writeCustomerCache(id, d))
      .catch(() => undefined);
  };

  const load = () => {
    if (!isAdmin || !user) return;
    if (!cachedRows) setLoading(true);
    setError(null);
    adminListCustomers({ data: { adminPhone: user.phone } })
      .then((res) => {
        cachedRows = res;
        setRows(res);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, user?.phone]);

  return (
    <main className="flex min-h-screen flex-col bg-background">
      <div className="site-card w-full flex-1">
        <SiteHeader />

        <section className="px-5 py-9 sm:px-10 sm:py-12">
          <h1 className="text-3xl font-extrabold tracking-tight">Admin console</h1>

          {!isAdmin ? (
            <div className="mt-6 max-w-md rounded-xl border border-border p-6">
              <p className="text-sm text-muted-foreground">
                Sign in with an authorised admin mobile number to view registrations.
              </p>
              <Button type="button" className="btn-primary mt-4" onClick={() => setLoginOpen(true)}>
                Sign in as admin
              </Button>
              <LoginDialog open={loginOpen} onOpenChange={setLoginOpen} />
            </div>
          ) : (
            <>
              <div className="mt-6 flex flex-wrap items-center gap-2">
                {(
                  [
                    { key: "users", label: "Registrations" },
                    { key: "ledger", label: "Payment ledger" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setTab(t.key)}
                    className={`rounded-full border px-4 py-2 text-[0.65rem] font-semibold uppercase tracking-[0.12em] ${
                      tab === t.key
                        ? "border-foreground bg-foreground text-background"
                        : "border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {tab === "ledger" ? (
                <div className="mt-6">
                  <AdminLedger adminPhone={user?.phone ?? ""} />
                </div>
              ) : (
                <>
                  <div className="mt-6 relative max-w-sm">
                    <Search
                      size={15}
                      strokeWidth={1.75}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                    />
                    <input
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search by name or mobile number"
                      aria-label="Search users"
                      className="w-full rounded-md border border-border bg-background py-2 pl-9 pr-3 text-sm outline-none focus:border-foreground"
                    />
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {FILTERS.map((f) => (
                      <button
                        key={f.key}
                        type="button"
                        onClick={() => setFilter(f.key)}
                        className={`rounded-full border px-4 py-2 text-[0.65rem] font-semibold uppercase tracking-[0.12em] ${
                          filter === f.key
                            ? "border-foreground bg-foreground text-background"
                            : "border-border text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      Registered between
                    </span>
                    <DatePick value={from} onChange={setFrom} label="From date" />
                    <DatePick value={to} onChange={setTo} label="To date" />
                    {from || to ? (
                      <button
                        type="button"
                        className="text-[0.65rem] font-semibold text-muted-foreground underline"
                        onClick={() => {
                          setFrom(undefined);
                          setTo(undefined);
                        }}
                      >
                        Clear
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={load}
                      className="ml-auto inline-flex items-center gap-1 text-[0.65rem] font-semibold text-muted-foreground hover:text-foreground"
                    >
                      <RefreshCw size={13} strokeWidth={1.75} /> Refresh
                    </button>
                  </div>

                  {error ? (
                    <p className="mt-4 text-xs font-semibold text-destructive">{error}</p>
                  ) : null}

                  {/* Mobile card list */}
                  <div className="mt-6 space-y-3 md:hidden">
                    {visibleRows.map((r) => (
                      <div key={r.id} className="rounded-xl border border-border p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <Link
                              to="/admin/$customerId"
                              params={{ customerId: r.id }}
                              onMouseEnter={() => prefetchCustomer(r.id)}
                              onTouchStart={() => prefetchCustomer(r.id)}
                              className="block truncate text-base font-semibold underline-offset-4 hover:underline"
                            >
                              {r.name}
                            </Link>
                            <p className="text-sm text-muted-foreground">+91 {r.phone}</p>
                          </div>
                          <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.12em]">
                            {STATE_LABEL[r.state]}
                          </span>
                        </div>
                        <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <dt className="text-muted-foreground">Registered</dt>
                            <dd className="font-medium">
                              {format(new Date(r.createdAt), "dd MMM yyyy, HH:mm")}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-muted-foreground">City</dt>
                            <dd className="font-medium">{r.city}</dd>
                          </div>
                          <div>
                            <dt className="text-muted-foreground">People</dt>
                            <dd className="font-medium">{r.people}</dd>
                          </div>
                          <div>
                            <dt className="text-muted-foreground">Documents</dt>
                            <dd className="font-medium">
                              {r.docsUploaded}/{r.docsTotal || 3}
                            </dd>
                          </div>
                        </dl>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="mt-3 h-9 w-full gap-1 text-xs"
                          disabled={r.state !== "verified" || pdfFor === r.id}
                          onClick={() => makePdf(r)}
                        >
                          <FileDown size={13} strokeWidth={1.75} />
                          {pdfFor === r.id ? "Building…" : "Download PDF data"}
                        </Button>
                      </div>
                    ))}
                    {!visibleRows.length && !loading ? (
                      <p className="rounded-xl border border-border px-4 py-8 text-center text-sm text-muted-foreground">
                        No users found for this filter.
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-6 hidden overflow-x-auto rounded-xl border border-border md:block">
                    <table className="w-full min-w-[720px] text-left">
                      <thead>
                        <tr className="border-b border-border">
                          {[
                            "Name",
                            "Mobile",
                            "Registered on",
                            "City",
                            "People",
                            "Documents",
                            "Status",
                            "PDF data",
                          ].map((h) => (
                            <th
                              key={h}
                              className="px-4 py-3 text-[0.58rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground"
                            >
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {visibleRows.map((r) => (
                          <tr
                            key={r.id}
                            className="border-b border-border/70 last:border-0 hover:bg-muted/50"
                          >
                            <td className="px-4 py-3">
                              <Link
                                to="/admin/$customerId"
                                params={{ customerId: r.id }}
                                onMouseEnter={() => prefetchCustomer(r.id)}
                                onTouchStart={() => prefetchCustomer(r.id)}
                                className="text-sm font-semibold underline-offset-4 hover:underline"
                              >
                                {r.name}
                              </Link>
                            </td>
                            <td className="px-4 py-3 text-sm">+91 {r.phone}</td>
                            <td className="px-4 py-3 text-sm">
                              {format(new Date(r.createdAt), "dd MMM yyyy, HH:mm")}
                            </td>
                            <td className="px-4 py-3 text-sm">{r.city}</td>
                            <td className="px-4 py-3 text-sm">{r.people}</td>
                            <td className="px-4 py-3 text-sm">
                              {r.docsUploaded}/{r.docsTotal || 3}
                            </td>
                            <td className="px-4 py-3">
                              <span className="rounded-full bg-muted px-2.5 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.12em]">
                                {STATE_LABEL[r.state]}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-8 gap-1 px-2 text-[0.7rem]"
                                disabled={r.state !== "verified" || pdfFor === r.id}
                                title={
                                  r.state === "verified"
                                    ? "Download auto-filled customer PDF"
                                    : "Available once the customer's documents are verified"
                                }
                                onClick={() => makePdf(r)}
                              >
                                <FileDown size={13} strokeWidth={1.75} />
                                {pdfFor === r.id ? "Building…" : "PDF"}
                              </Button>
                            </td>
                          </tr>
                        ))}
                        {!visibleRows.length && !loading ? (
                          <tr>
                            <td
                              colSpan={8}
                              className="px-4 py-8 text-center text-sm text-muted-foreground"
                            >
                              No users found for this filter.
                            </td>
                          </tr>
                        ) : null}
                      </tbody>
                    </table>
                  </div>
                  {loading ? <p className="mt-3 text-xs text-muted-foreground">Loading…</p> : null}
                </>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
