import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { CalendarDays, RefreshCw } from "lucide-react";
import { format } from "date-fns";

import { SiteHeader } from "@/components/SiteHeader";
import { LoginDialog } from "@/components/LoginDialog";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useLocalUser } from "@/lib/auth-store";
import { isAdminPhone } from "@/lib/admin-phones";
import { adminListCustomers, type AdminCustomerRow, type AdminFilter } from "@/lib/admin.functions";
import { adminListContacts, type ContactDto } from "@/lib/contacts.functions";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [
      { title: "Admin — Friends Car Registrations" },
      { name: "description", content: "Internal admin console for Friends Car customer registrations and document verification." },
      { property: "og:title", content: "Admin — Friends Car Registrations" },
      { property: "og:description", content: "Internal admin console for Friends Car registrations." },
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

function AdminPage() {
  const user = useLocalUser();
  const isAdmin = isAdminPhone(user?.phone);
  const [loginOpen, setLoginOpen] = useState(false);
  const [filter, setFilter] = useState<AdminFilter>("all");
  const [from, setFrom] = useState<Date | undefined>(undefined);
  const [to, setTo] = useState<Date | undefined>(undefined);
  const [rows, setRows] = useState<AdminCustomerRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [contactsFor, setContactsFor] = useState<AdminCustomerRow | null>(null);
  const [contacts, setContacts] = useState<ContactDto[]>([]);
  const [contactsLoading, setContactsLoading] = useState(false);

  const openContacts = (row: AdminCustomerRow) => {
    if (!user) return;
    setContactsFor(row);
    setContacts([]);
    setContactsLoading(true);
    adminListContacts({ data: { adminPhone: user.phone, customerId: row.id } })
      .then(setContacts)
      .catch(() => setContacts([]))
      .finally(() => setContactsLoading(false));
  };

  const range = useMemo(() => {
    const start = from ? new Date(from) : undefined;
    if (start) start.setHours(0, 0, 0, 0);
    const end = to ? new Date(to) : undefined;
    if (end) end.setHours(23, 59, 59, 999);
    return { start, end };
  }, [from, to]);

  const load = () => {
    if (!isAdmin || !user) return;
    setLoading(true);
    setError(null);
    adminListCustomers({
      data: {
        adminPhone: user.phone,
        filter,
        ...(range.start ? { from: range.start.toISOString() } : {}),
        ...(range.end ? { to: range.end.toISOString() } : {}),
      },
    })
      .then(setRows)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, user?.phone, filter, range.start?.getTime(), range.end?.getTime()]);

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

              {error ? <p className="mt-4 text-xs font-semibold text-destructive">{error}</p> : null}

              <div className="mt-6 overflow-x-auto rounded-xl border border-border">
                <table className="w-full min-w-[720px] text-left">
                  <thead>
                    <tr className="border-b border-border">
                      {["Name", "Mobile", "Registered on", "People", "Documents", "Contacts", "Status"].map((h) => (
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
                    {rows.map((r) => (
                      <tr key={r.id} className="border-b border-border/70 last:border-0 hover:bg-muted/50">
                        <td className="px-4 py-3">
                          <Link
                            to="/admin/$customerId"
                            params={{ customerId: r.id }}
                            className="text-sm font-semibold underline-offset-4 hover:underline"
                          >
                            {r.name}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-sm">+91 {r.phone}</td>
                        <td className="px-4 py-3 text-sm">{format(new Date(r.createdAt), "dd MMM yyyy, HH:mm")}</td>
                        <td className="px-4 py-3 text-sm">{r.people}</td>
                        <td className="px-4 py-3 text-sm">
                          {r.docsUploaded}/{r.docsTotal || 3}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => openContacts(r)}
                            className="text-sm font-semibold underline-offset-4 hover:underline"
                          >
                            {r.contacts} saved
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-full bg-muted px-2.5 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.12em]">
                            {STATE_LABEL[r.state]}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {!rows.length && !loading ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-sm text-muted-foreground">
                          No users found for this filter.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
              {loading ? <p className="mt-3 text-xs text-muted-foreground">Loading…</p> : null}

              <Dialog open={!!contactsFor} onOpenChange={(v) => !v && setContactsFor(null)}>
                <DialogContent className="max-h-[85vh] w-[calc(100vw-1.5rem)] max-w-lg overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="text-xl font-extrabold tracking-tight">
                      {contactsFor?.name}'s contacts
                    </DialogTitle>
                  </DialogHeader>
                  {contactsLoading ? (
                    <p className="text-xs text-muted-foreground">Loading contacts…</p>
                  ) : contacts.length ? (
                    <ul className="divide-y divide-border/70">
                      {contacts.map((c, i) => (
                        <li key={`${c.phone}-${i}`} className="flex items-center justify-between gap-3 py-2">
                          <span className="min-w-0 truncate text-sm font-semibold">{c.name || "Unnamed"}</span>
                          <span className="shrink-0 text-xs text-muted-foreground">{c.phone}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-muted-foreground">No contacts shared by this user.</p>
                  )}
                </DialogContent>
              </Dialog>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
