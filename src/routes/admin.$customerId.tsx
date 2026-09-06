import { DocThumb } from "@/components/DocThumb";
import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Check, Trash2, X } from "lucide-react";
import { format } from "date-fns";

import { SiteHeader } from "@/components/SiteHeader";
import { AdminBookings } from "@/components/AdminBookings";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLocalUser } from "@/lib/auth-store";
import { isAdminPhone } from "@/lib/admin-phones";
import {
  adminGetCustomer,
  adminSetPersonStatus,
  adminSetDocStatus,
  adminDeletePerson,
} from "@/lib/admin.functions";
import type { PersonDto, StatusDto } from "@/lib/people-shared";
import { readCustomerCache, writeCustomerCache } from "@/lib/admin-cache";

export const Route = createFileRoute("/admin/$customerId")({
  head: () => ({
    meta: [
      { title: "Customer documents — Friends Car Admin" },
      {
        name: "description",
        content:
          "Review uploaded verification documents and approve or deny a Friends Car booking.",
      },
      { property: "og:title", content: "Customer documents — Friends Car Admin" },
      { property: "og:description", content: "Review and verify customer documents." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminCustomerPage,
});

type CustomerDetail = {
  id: string;
  name: string;
  phone: string;
  createdAt: string;
  people: PersonDto[];
};

type RowDef = {
  key: "id" | "id_back" | "licence" | "live" | "occupation";
  title: string;
  detail: string;
};

const SELF_ROWS: RowDef[] = [
  { key: "id", title: "Verification ID — Front", detail: "Aadhaar / Voter ID / Passport (front)" },
  { key: "id_back", title: "Verification ID — Back", detail: "Back side of the same ID" },
  { key: "licence", title: "Driving Licence", detail: "Valid driving licence" },
  { key: "live", title: "Live Picture", detail: "Live photo on a white background" },
  { key: "occupation", title: "Occupation proof", detail: "Student ID / Work ID card" },
];

const PASSENGER_ROWS: RowDef[] = [
  { key: "id", title: "Aadhaar card — Front", detail: "Co-passenger Aadhaar (front)" },
  { key: "id_back", title: "Aadhaar card — Back", detail: "Co-passenger Aadhaar (back)" },
];

function StatusPill({ status }: { status: StatusDto }) {
  const map: Record<StatusDto, string> = {
    pending: "bg-muted text-muted-foreground",
    approved: "bg-primary text-primary-foreground",
    rejected: "bg-destructive text-destructive-foreground",
  };
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.12em] ${map[status]}`}
    >
      {status}
    </span>
  );
}

function AdminCustomerPage() {
  const { customerId } = useParams({ from: "/admin/$customerId" });
  const user = useLocalUser();
  const isAdmin = isAdminPhone(user?.phone);
  const [data, setData] = useState<CustomerDetail | null>(() =>
    readCustomerCache<CustomerDetail>(customerId),
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [viewer, setViewer] = useState<string | null>(null);

  const load = () => {
    if (!isAdmin || !user) return;
    adminGetCustomer({ data: { adminPhone: user.phone, customerId } })
      .then((d) => {
        if (d) writeCustomerCache(customerId, d);
        setData(d as CustomerDetail | null);
      })
      .catch((e: Error) => setError(e.message));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, user?.phone, customerId]);

  const setStatus = async (personId: string, status: StatusDto) => {
    if (!user) return;
    setBusy(true);
    try {
      await adminSetPersonStatus({ data: { adminPhone: user.phone, personId, status } });
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const setDocStatus = async (personId: string, docKey: string, status: StatusDto) => {
    if (!user) return;
    setBusy(true);
    try {
      await adminSetDocStatus({ data: { adminPhone: user.phone, personId, docKey, status } });
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const removePerson = async (personId: string, name: string) => {
    if (!user) return;
    if (!window.confirm(`Delete ${name || "this passenger"}? This removes their documents too.`))
      return;
    setBusy(true);
    try {
      await adminDeletePerson({ data: { adminPhone: user.phone, personId } });
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col bg-background">
      <div className="site-card w-full flex-1">
        <SiteHeader />

        <section className="px-5 py-9 sm:px-10 sm:py-12">
          <Link
            to="/admin"
            className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft size={14} strokeWidth={1.75} /> Back to all users
          </Link>

          {!isAdmin ? (
            <p className="mt-6 text-sm text-muted-foreground">
              Sign in with an admin number to view this page.
            </p>
          ) : !data ? (
            <p className="mt-6 text-sm text-muted-foreground">{error ?? "Loading…"}</p>
          ) : (
            <>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight">{data.name}</h1>
              <p className="text-sm text-muted-foreground">
                +91 {data.phone} · registered{" "}
                {format(new Date(data.createdAt), "dd MMM yyyy, HH:mm")}
              </p>

              {error ? (
                <p className="mt-4 text-xs font-semibold text-destructive">{error}</p>
              ) : null}

              <div className="mt-8 space-y-6">
                {data.people.map((person, i) => (
                  <div key={person.id} className="rounded-xl border border-border">
                    <div className="border-b border-border px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                          {person.isSelf ? "Lead Traveller" : `Passenger ${i}`}
                        </span>
                        <span className="min-w-0 truncate text-sm font-semibold">
                          {person.name || "Unnamed"}
                        </span>
                        {person.phone ? (
                          <span className="text-xs text-muted-foreground">
                            +91 {person.phone}{" "}
                            {person.phoneVerified ? "· verified" : "· unverified"}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">No mobile number</span>
                        )}

                        <StatusPill status={person.status} />
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2 sm:ml-auto sm:mt-2 sm:justify-end">
                        <Button
                          type="button"
                          size="sm"
                          className="btn-primary min-h-9 flex-1 gap-1 sm:flex-none"
                          disabled={busy}
                          onClick={() => setStatus(person.id, "approved")}
                        >
                          <Check size={14} strokeWidth={2} />{" "}
                          {person.isSelf ? "Approve Lead Traveller" : "Approve Passenger"}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="min-h-9 flex-1 gap-1 sm:flex-none"
                          disabled={busy}
                          onClick={() => setStatus(person.id, "rejected")}
                        >
                          <X size={14} strokeWidth={2} /> Deny
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          aria-label="Delete passenger"
                          title="Delete passenger"
                          className="h-9 w-9 shrink-0 p-0 text-destructive hover:bg-destructive hover:text-destructive-foreground"
                          disabled={busy}
                          onClick={() => removePerson(person.id, person.name)}
                        >
                          <Trash2 size={14} strokeWidth={2} />
                        </Button>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[640px] text-left">
                        <thead>
                          <tr className="border-b border-border">
                            {["Details", "Uploaded document", "Approval status"].map((h) => (
                              <th
                                key={h}
                                className="px-4 py-2 text-[0.58rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground"
                              >
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {(person.isSelf ? SELF_ROWS : PASSENGER_ROWS).map((row) => {
                            const entry = person.docs[row.key];
                            return (
                              <tr
                                key={row.key}
                                className="border-b border-border/70 last:border-0 align-top"
                              >
                                <td className="px-4 py-3">
                                  <p className="text-sm font-semibold">{row.title}</p>
                                  <p className="mt-0.5 text-[0.68rem] text-muted-foreground">
                                    {row.detail}
                                  </p>
                                </td>
                                <td className="px-4 py-3">
                                  <DocThumb
                                    file={entry?.file}
                                    alt={`${row.title} uploaded by ${person.name}`}
                                    className="h-24 w-36 rounded-md border border-border object-cover"
                                    onOpen={setViewer}
                                  />
                                </td>

                                <td className="px-4 py-3">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <StatusPill status={entry?.status ?? "pending"} />
                                    <Button
                                      type="button"
                                      size="sm"
                                      className="btn-primary h-7 gap-1 px-2 text-[0.7rem]"
                                      disabled={busy || !entry?.file}
                                      onClick={() => setDocStatus(person.id, row.key, "approved")}
                                    >
                                      <Check size={12} strokeWidth={2} /> Approve
                                    </Button>
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="outline"
                                      className="h-7 gap-1 px-2 text-[0.7rem]"
                                      disabled={busy || !entry?.file}
                                      onClick={() => setDocStatus(person.id, row.key, "rejected")}
                                    >
                                      <X size={12} strokeWidth={2} /> Deny
                                    </Button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
                {!data.people.length ? (
                  <p className="text-sm text-muted-foreground">
                    This user has not uploaded any documents yet.
                  </p>
                ) : null}
              </div>

              <AdminBookings
                adminPhone={user!.phone}
                customerPhone={data.phone}
                customerName={data.name}
              />
            </>
          )}
        </section>

        <Dialog open={!!viewer} onOpenChange={(v) => !v && setViewer(null)}>
          <DialogContent className="max-h-[95vh] w-[calc(100vw-1.5rem)] max-w-4xl overflow-auto p-3">
            <DialogHeader className="sr-only">
              <DialogTitle>Document preview</DialogTitle>
            </DialogHeader>
            {viewer?.startsWith("data:image") || viewer?.match(/\.(png|jpe?g|webp|gif)$/i) ? (
              <img
                src={viewer}
                alt="Uploaded document full view"
                className="mx-auto max-h-[85vh] w-auto rounded-md"
              />
            ) : viewer ? (
              <iframe
                src={viewer}
                title="Uploaded document"
                className="h-[80vh] w-full rounded-md"
              />
            ) : null}
          </DialogContent>
        </Dialog>
      </div>
    </main>
  );
}
