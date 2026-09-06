import { useEffect, useRef, useState } from "react";
import { Camera, Check, Clock, Lock, Pencil, Plus, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DocThumb } from "@/components/DocThumb";
import { LiveCapture } from "@/components/LiveCapture";
import { useLocalUser } from "@/lib/auth-store";
import {
  fileToDataUrl,
  newPerson,
  savePeople,
  usePeople,
  type DocKey,
  type DocStatus,
  type Person,
} from "@/lib/docs-store";
import { getCustomerPeople, saveCustomerPeople } from "@/lib/customers.functions";
import { sendOtp, verifyOtp } from "@/lib/otp.functions";
import type { PersonDto } from "@/lib/people-shared";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode?: "upload" | "status";
};

type RowDef = { key: DocKey; title: string; detail: string; liveOnly?: boolean };

const SELF_ROWS: RowDef[] = [
  {
    key: "id",
    title: "Verification ID — Front side",
    detail: "Aadhaar Card, Voter ID or Indian Passport (any one) — front side",
  },
  {
    key: "id_back",
    title: "Verification ID — Back side",
    detail: "Back side of the same Verification ID",
  },
  {
    key: "licence",
    title: "Driving Licence",
    detail: "Clear photo or scan of a valid driving licence",
  },
  {
    key: "live",
    title: "Live Picture",
    detail: "Click a live photo in front of a plain white background",
    liveOnly: true,
  },
  {
    key: "occupation",
    title: "Occupation proof",
    detail: "Student ID card for students, Work ID card for professionals",
  },
];

const PASSENGER_ROWS: RowDef[] = [
  {
    key: "id",
    title: "Aadhaar card — Front side",
    detail: "Front side of the co-passenger's Aadhaar card",
  },
  {
    key: "id_back",
    title: "Aadhaar card — Back side",
    detail: "Back side of the co-passenger's Aadhaar card",
  },
];

function StatusPill({ status }: { status: DocStatus }) {
  const map: Record<DocStatus, { label: string; className: string; icon: typeof Check }> = {
    pending: { label: "Pending", className: "bg-muted text-muted-foreground", icon: Clock },
    approved: { label: "Approved", className: "bg-primary text-primary-foreground", icon: Check },
    rejected: {
      label: "Rejected",
      className: "bg-destructive text-destructive-foreground",
      icon: X,
    },
  };
  const { label, className, icon: Icon } = map[status];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.12em] ${className}`}
    >
      <Icon size={12} strokeWidth={2} />
      {label}
    </span>
  );
}

function DocCell({
  person,
  row,
  locked,
  onFile,
  onLive,
  onClear,
}: {
  person: Person;
  row: RowDef;
  locked: boolean;
  onFile: (file: File) => void;
  onLive: () => void;
  onClear: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const entry = person.docs[row.key];

  return (
    <div className="flex flex-col gap-2">
      {entry.file ? (
        <div className="flex items-center gap-2">
          <DocThumb file={entry.file} alt={`${row.title} preview`} />
          {!locked ? (
            <div className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => (row.liveOnly ? onLive() : inputRef.current?.click())}
                className="inline-flex items-center gap-1 text-[0.65rem] font-semibold text-muted-foreground hover:text-foreground"
              >
                <Pencil size={12} strokeWidth={1.75} /> Replace
              </button>
              <button
                type="button"
                onClick={onClear}
                className="inline-flex items-center gap-1 text-[0.65rem] font-semibold text-muted-foreground hover:text-destructive"
              >
                <Trash2 size={12} strokeWidth={1.75} /> Remove
              </button>
            </div>
          ) : null}
        </div>
      ) : locked ? (
        <span className="text-xs text-muted-foreground">Not uploaded</span>
      ) : row.liveOnly ? (
        <Button type="button" variant="outline" size="sm" className="w-fit gap-2" onClick={onLive}>
          <Camera size={14} strokeWidth={1.75} /> Click live picture
        </Button>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-fit gap-2"
          onClick={() => inputRef.current?.click()}
        >
          <Upload size={14} strokeWidth={1.75} /> Upload / Click
        </Button>
      )}

      {!row.liveOnly && !locked ? (
        <input
          ref={inputRef}
          type="file"
          accept="image/*,application/pdf"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFile(file);
            e.target.value = "";
          }}
        />
      ) : null}
    </div>
  );
}

/** OTP verification for a co-passenger's mobile number. */
function PassengerPhone({
  person,
  locked,
  takenPhones,
  onChange,
  onVerified,
}: {
  person: Person;
  locked: boolean;
  takenPhones: string[];
  onChange: (phone: string) => void;
  onVerified: () => void;
}) {
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const digits = person.phone.replace(/\D/g, "");
  const duplicate = digits.length === 10 && takenPhones.includes(digits);
  const valid = digits.length === 10 && !duplicate;

  if (person.phoneVerified) {
    return (
      <span className="inline-flex items-center gap-1 text-[0.65rem] font-semibold text-primary">
        <Check size={12} strokeWidth={2} /> +91 {person.phone} verified
      </span>
    );
  }

  const send = async () => {
    if (duplicate) {
      setError("This number is already used by another traveller.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await sendOtp({ data: { phone: person.phone } });
      if (!res.ok) setError(res.error ?? "Could not send OTP.");
      else setSent(true);
    } catch {
      setError("Could not send OTP. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await verifyOtp({ data: { phone: person.phone, code } });
      if (!res.ok) setError(res.error ?? "Incorrect OTP.");
      else onVerified();
    } catch {
      setError("Could not verify OTP. Please try again.");
    } finally {
      setBusy(false);
    }
  };


  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        value={person.phone}
        placeholder="Co-passenger mobile"
        inputMode="numeric"
        disabled={locked || sent}
        className="h-9 w-full sm:w-44"
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 10))}
      />
      {!sent ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!valid || locked || busy}
          onClick={send}
        >
          {busy ? "Sending…" : "Send OTP"}
        </Button>
      ) : (
        <>
          <Input
            value={code}
            placeholder="Enter OTP"
            inputMode="numeric"
            className="h-9 w-28"
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          />
          <Button type="button" size="sm" disabled={code.length < 4 || busy} onClick={verify}>
            {busy ? "Verifying…" : "Verify"}
          </Button>
          <button
            type="button"
            className="text-[0.65rem] font-semibold text-muted-foreground hover:text-foreground"
            disabled={busy}
            onClick={send}
          >
            Resend
          </button>
        </>
      )}
      {error ? (
        <p className="w-full text-[0.65rem] font-semibold text-destructive">{error}</p>
      ) : null}
    </div>
  );
}

export function DocumentsDialog({ open, onOpenChange, mode = "upload" }: Props) {
  const user = useLocalUser();
  const stored = usePeople();
  const [people, setPeople] = useState<Person[]>([]);
  const [liveFor, setLiveFor] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSaved(false);
    setPeople(stored.length ? structuredClone(stored) : [newPerson(user?.name ?? "", true)]);

    if (!user?.phone) return;
    let cancelled = false;
    setBusy(true);
    getCustomerPeople({ data: { phone: user.phone } })
      .then((remote) => {
        if (cancelled) return;
        if (remote.length) {
          const mapped = remote as unknown as Person[];
          setPeople(mapped);
          savePeople(mapped);
        }
      })
      .catch(() => undefined)
      .finally(() => !cancelled && setBusy(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const update = (personId: string, fn: (p: Person) => Person) =>
    setPeople((list) => list.map((p) => (p.id === personId ? fn(p) : p)));

  const persist = async (list: Person[], markSaved: boolean) => {
    savePeople(list);
    if (!user?.phone) {
      if (markSaved) setSaved(true);
      return;
    }
    setBusy(true);
    try {
      const res = await saveCustomerPeople({
        data: {
          phone: user.phone,
          customerName: user.name,
          people: list as unknown as PersonDto[],
        },
      });
      const remote = res?.people ?? [];
      if (remote.length) {
        setPeople(remote as unknown as Person[]);
        savePeople(remote as unknown as Person[]);
      }

      if (markSaved) setSaved(true);
    } catch (err) {
      toast.error("Could not save documents. Please check your connection and try again.");
      console.error("saveCustomerPeople failed", err);
    } finally {
      setBusy(false);
    }
  };

  const setDoc = (personId: string, key: DocKey, file?: string) => {
    let next: Person[] = [];
    setPeople((list) => {
      next = list.map((p) =>
        p.id === personId
          ? { ...p, docs: { ...p.docs, [key]: { file, status: "pending" as DocStatus } } }
          : p,
      );
      return next;
    });
    // save immediately on upload/removal
    void persist(next, false);
  };

  const unverifiedPassenger = people.some((p) => !p.isSelf && !p.phoneVerified);

  const save = async () => {
    if (unverifiedPassenger) {
      toast.error("Verify every co-passenger's mobile number with OTP before saving.");
      return;
    }
    await persist(people, true);
  };

  const allLocked = people.length > 0 && people.every((p) => p.status === "approved");


  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="flex max-h-[85dvh] w-[calc(100vw-1.5rem)] max-w-4xl flex-col overflow-hidden p-4 sm:max-w-4xl sm:p-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-extrabold tracking-tight sm:text-2xl">
              {mode === "status" ? "Document status" : "Upload documents"}
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground">
            {mode === "status"
              ? "Review, edit and re-submit your documents. Approved documents are locked; rejected ones can be replaced and re-submitted."
              : "Upload the documents below for yourself and any additional passengers."}
          </p>

          <div className="-mx-1 flex-1 space-y-5 overflow-y-auto overscroll-contain px-1 py-1 [-webkit-overflow-scrolling:touch]">
            {people.map((person, i) => {
              const locked = person.status === "approved";
              const rows = person.isSelf ? SELF_ROWS : PASSENGER_ROWS;
              return (
                <div key={person.id} className="rounded-xl border border-border">
                  <div className="flex flex-col gap-3 border-b border-border p-3 sm:flex-row sm:flex-wrap sm:items-center sm:px-4">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        {person.isSelf ? "Lead Traveller" : `Passenger ${i}`}
                      </span>
                      {locked ? (
                        <span className="inline-flex shrink-0 items-center gap-1 text-[0.65rem] font-semibold text-muted-foreground">
                          <Lock size={12} strokeWidth={1.75} /> Locked
                        </span>
                      ) : null}
                      {!person.isSelf && !locked ? (
                        <button
                          type="button"
                          className="ml-auto inline-flex shrink-0 items-center gap-1 text-[0.65rem] font-semibold text-muted-foreground hover:text-destructive sm:hidden"
                          onClick={() =>
                            setPeople((list) => list.filter((p) => p.id !== person.id))
                          }
                        >
                          <Trash2 size={12} strokeWidth={1.75} /> Remove
                        </button>
                      ) : null}
                    </div>
                    <Input
                      value={person.name}
                      placeholder="Full name (as on Government ID)"
                      className="h-9 w-full sm:max-w-xs"
                      disabled={locked}
                      onChange={(e) => update(person.id, (p) => ({ ...p, name: e.target.value }))}
                    />
                    {!person.isSelf ? (
                      <PassengerPhone
                        person={person}
                        locked={locked}
                        takenPhones={people
                          .filter((p) => p.id !== person.id)
                          .map((p) => p.phone.replace(/\D/g, ""))
                          .concat((user?.phone ?? "").replace(/\D/g, ""))
                          .filter((p) => p.length === 10)}
                        onChange={(phone) => update(person.id, (p) => ({ ...p, phone }))}
                        onVerified={() => update(person.id, (p) => ({ ...p, phoneVerified: true }))}
                      />
                    ) : null}

                    {!person.isSelf && !locked ? (
                      <button
                        type="button"
                        className="ml-auto hidden items-center gap-1 text-[0.65rem] font-semibold text-muted-foreground hover:text-destructive sm:inline-flex"
                        onClick={() => setPeople((list) => list.filter((p) => p.id !== person.id))}
                      >
                        <Trash2 size={12} strokeWidth={1.75} /> Remove passenger
                      </button>
                    ) : null}
                  </div>

                  <div className="hidden grid-cols-[1.4fr_1fr_auto] gap-3 border-b border-border px-4 py-2 sm:grid">
                    {["Details", "Upload", "Approval status"].map((h) => (
                      <span
                        key={h}
                        className="text-[0.58rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground"
                      >
                        {h}
                      </span>
                    ))}
                  </div>

                  <div className="divide-y divide-border/70">
                    {rows.map((row) => (
                      <div
                        key={row.key}
                        className="grid gap-3 p-3 sm:grid-cols-[1.4fr_1fr_auto] sm:items-start sm:px-4"
                      >
                        <div className="min-w-0">
                          <div className="flex items-start justify-between gap-3">
                            <p className="text-sm font-semibold">{row.title}</p>
                            <span className="sm:hidden">
                              <StatusPill status={person.docs[row.key].status} />
                            </span>
                          </div>
                          <p className="mt-0.5 text-[0.68rem] leading-relaxed text-muted-foreground">
                            {row.detail}
                          </p>
                        </div>
                        <div className="min-w-0">
                          <DocCell
                            person={person}
                            row={row}
                            locked={locked || person.docs[row.key].status === "approved"}
                            onFile={async (file) =>
                              setDoc(person.id, row.key, await fileToDataUrl(file))
                            }
                            onLive={() => setLiveFor(person.id)}
                            onClear={() => setDoc(person.id, row.key, undefined)}
                          />
                        </div>
                        <div className="hidden sm:block">
                          <StatusPill status={person.docs[row.key].status} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="shrink-0 border-t border-border bg-background pt-3 pb-[env(safe-area-inset-bottom)]">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Button
                type="button"
                variant="outline"
                className="gap-2"
                disabled={unverifiedPassenger}
                title={
                  unverifiedPassenger
                    ? "Verify the current co-passenger's mobile number first"
                    : undefined
                }
                onClick={() => setPeople((list) => [...list, newPerson("")])}
              >
                <Plus size={14} strokeWidth={1.75} /> Add passenger
              </Button>
              <Button
                type="button"
                className="btn-primary sm:ml-auto"
                disabled={busy || allLocked || unverifiedPassenger}
                onClick={save}
              >
                {busy ? "Saving…" : allLocked ? "Approved · locked" : "Save and Upload Details"}
              </Button>

            </div>
            {saved ? (
              <p className="pt-2 text-xs font-semibold text-muted-foreground">
                Details saved. Our team will review and approve your documents.
              </p>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>

      <LiveCapture
        open={!!liveFor}
        onOpenChange={(v) => !v && setLiveFor(null)}
        onCapture={(dataUrl) => {
          if (liveFor) setDoc(liveFor, "live", dataUrl);
        }}
      />
    </>
  );
}
