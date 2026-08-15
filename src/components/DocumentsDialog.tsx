import { useEffect, useRef, useState } from "react";
import { Camera, Check, Clock, Pencil, Plus, Trash2, Upload, X } from "lucide-react";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import type { PersonDto } from "@/lib/people-shared";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode?: "upload" | "status";
};

const ROWS: { key: DocKey; title: string; detail: string; liveOnly?: boolean }[] = [
  {
    key: "id",
    title: "Verification ID",
    detail: "Aadhaar Card, PAN Card, Voter ID or Indian Passport (any one)",
  },
  { key: "licence", title: "Driving Licence", detail: "Clear photo or scan of a valid driving licence" },
  {
    key: "live",
    title: "Live Picture",
    detail: "Click a live photo in front of a plain white background",
    liveOnly: true,
  },
];

function StatusPill({ status }: { status: DocStatus }) {
  const map: Record<DocStatus, { label: string; className: string; icon: typeof Check }> = {
    pending: { label: "Pending", className: "bg-muted text-muted-foreground", icon: Clock },
    approved: { label: "Approved", className: "bg-primary text-primary-foreground", icon: Check },
    rejected: { label: "Rejected", className: "bg-destructive text-destructive-foreground", icon: X },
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
  onFile,
  onLive,
  onClear,
}: {
  person: Person;
  row: (typeof ROWS)[number];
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
          {entry.file.startsWith("data:image") ? (
            <a href={entry.file} target="_blank" rel="noreferrer">
              <img
                src={entry.file}
                alt={`${row.title} preview`}
                className="h-14 w-20 rounded-md border border-border object-cover"
              />
            </a>
          ) : (
            <a
              href={entry.file}
              target="_blank"
              rel="noreferrer"
              className="rounded-md border border-border px-3 py-2 text-xs font-semibold"
            >
              Preview file
            </a>
          )}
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
        </div>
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

      {!row.liveOnly ? (
        <input
          ref={inputRef}
          type="file"
          accept="image/*,application/pdf"
          capture="environment"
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

  const setDoc = (personId: string, key: DocKey, file?: string) =>
    update(personId, (p) => ({
      ...p,
      docs: { ...p.docs, [key]: { file, status: "pending" } },
    }));

  const save = async () => {
    savePeople(people);
    if (user?.phone) {
      setBusy(true);
      try {
        await saveCustomerPeople({
          data: {
            phone: user.phone,
            customerName: user.name,
            people: people as unknown as PersonDto[],
          },
        });
        const remote = await getCustomerPeople({ data: { phone: user.phone } });
        if (remote.length) {
          setPeople(remote as unknown as Person[]);
          savePeople(remote as unknown as Person[]);
        }
      } catch {
        /* keep local copy */
      } finally {
        setBusy(false);
      }
    }
    setSaved(true);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[88vh] max-w-4xl overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-extrabold tracking-tight">
              {mode === "status" ? "Document status" : "Upload documents"}
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground">
            {mode === "status"
              ? "Review, edit and re-submit your documents. Approval is done by our team."
              : "Upload the documents below for yourself and any additional passengers."}
          </p>

          <div className="space-y-6">
            {people.map((person, i) => (
              <div key={person.id} className="rounded-xl border border-border">
                <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
                  <span className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    {person.isSelf ? "Primary driver" : `Passenger ${i}`}
                  </span>
                  <Input
                    value={person.name}
                    placeholder="Full name (as on Government ID)"
                    className="h-9 max-w-xs"
                    onChange={(e) => update(person.id, (p) => ({ ...p, name: e.target.value }))}
                  />
                  {!person.isSelf ? (
                    <button
                      type="button"
                      className="ml-auto inline-flex items-center gap-1 text-[0.65rem] font-semibold text-muted-foreground hover:text-destructive"
                      onClick={() => setPeople((list) => list.filter((p) => p.id !== person.id))}
                    >
                      <Trash2 size={12} strokeWidth={1.75} /> Remove passenger
                    </button>
                  ) : null}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left">
                    <thead>
                      <tr className="border-b border-border">
                        {["Details", "Upload", "Approval status"].map((h) => (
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
                      {ROWS.map((row) => (
                        <tr key={row.key} className="border-b border-border/70 last:border-0 align-top">
                          <td className="px-4 py-3">
                            <p className="text-sm font-semibold">{row.title}</p>
                            <p className="mt-0.5 max-w-[16rem] text-[0.68rem] leading-relaxed text-muted-foreground">
                              {row.detail}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <DocCell
                              person={person}
                              row={row}
                              onFile={async (file) => setDoc(person.id, row.key, await fileToDataUrl(file))}
                              onLive={() => setLiveFor(person.id)}
                              onClear={() => setDoc(person.id, row.key, undefined)}
                            />
                          </td>
                          <td className="px-4 py-3">
                            <StatusPill status={person.docs[row.key].status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              type="button"
              variant="outline"
              className="gap-2"
              onClick={() => setPeople((list) => [...list, newPerson("")])}
            >
              <Plus size={14} strokeWidth={1.75} /> Add passenger
            </Button>
            <Button type="button" className="btn-primary ml-auto" disabled={busy} onClick={save}>
              {busy ? "Saving…" : "Save and Upload Details"}
            </Button>
          </div>
          {saved ? (
            <p className="text-xs font-semibold text-muted-foreground">
              Details saved. Our team will review and approve your documents.
            </p>
          ) : null}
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
