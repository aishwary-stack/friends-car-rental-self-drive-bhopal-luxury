import { useRef, useState } from "react";
import { format } from "date-fns";
import { Camera, CheckCircle2, Gauge, Video } from "lucide-react";
import { toast } from "sonner";

import { saveTripStage, type BookingDto } from "@/lib/bookings.functions";
import { docSrc } from "@/lib/doc-url";

const MAX_BYTES = 24 * 1024 * 1024;

async function readFile(file: File): Promise<string> {
  // Photos are downscaled so they upload in a fraction of the time.
  if (file.type.startsWith("image/")) {
    const { fileToDataUrl } = await import("@/lib/docs-store");
    return fileToDataUrl(file, 1600);
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}

function Row({
  label,
  hint,
  icon,
  value,
  accept,
  capture,
  onPick,
  disabled,
}: {
  label: string;
  hint: string;
  icon: React.ReactNode;
  value: string | null;
  accept: string;
  capture: "environment" | "user";
  onPick: (dataUrl: string) => void;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
      <div className="flex min-w-0 items-center gap-2">
        <span className="text-muted-foreground">{icon}</span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{label}</p>
          <p className="truncate text-[0.65rem] uppercase tracking-[0.12em] text-muted-foreground">
            {value ? "Captured" : hint}
          </p>
        </div>
      </div>
      <input
        ref={ref}
        type="file"
        accept={accept}
        capture={capture}
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          if (file.size > MAX_BYTES) {
            toast.error("File too large — keep the recording under ~20 seconds.");
            return;
          }
          try {
            onPick(await readFile(file));
          } catch {
            toast.error("Could not read that file.");
          }
        }}
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => ref.current?.click()}
        className="shrink-0 rounded-md border border-foreground px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
      >
        {value ? "Retake" : "Capture"}
      </button>
    </div>
  );
}

function StageForm({
  stage,
  booking,
  onSaved,
}: {
  stage: "start" | "end";
  booking: BookingDto;
  onSaved: (b: BookingDto) => void;
}) {
  const [video, setVideo] = useState<string | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [odo, setOdo] = useState("");
  const [busy, setBusy] = useState(false);

  const ready = Boolean(video && photo && odo.trim() && Number(odo) >= 0);

  const submit = async () => {
    if (!ready || busy) return;
    setBusy(true);
    try {
      const updated = await saveTripStage({
        data: {
          phone: booking.phone,
          bookingId: booking.id,
          stage,
          video: video!,
          odoPhoto: photo!,
          odo: Number(odo),
        },
      });
      onSaved(updated);
      toast.success(stage === "start" ? "Journey started" : "Journey ended");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <Row
        label={stage === "start" ? "Car video (before pickup)" : "Car video (on return)"}
        hint="Record a walk-around video"
        icon={<Video size={16} strokeWidth={2} />}
        value={video}
        accept="video/*"
        capture="environment"
        onPick={setVideo}
        disabled={busy}
      />
      <Row
        label="Odometer photo"
        hint="Click a clear photo of the meter"
        icon={<Camera size={16} strokeWidth={2} />}
        value={photo}
        accept="image/*"
        capture="environment"
        onPick={setPhoto}
        disabled={busy}
      />
      <div className="flex items-center gap-2 rounded-xl border border-border p-3">
        <Gauge size={16} strokeWidth={2} className="text-muted-foreground" />
        <input
          inputMode="numeric"
          value={odo}
          disabled={busy}
          onChange={(e) => setOdo(e.target.value.replace(/[^0-9]/g, ""))}
          placeholder="Odometer reading (kms)"
          className="w-full bg-transparent text-sm font-semibold outline-none"
        />
      </div>
      <button
        type="button"
        className="btn-primary w-full disabled:opacity-50"
        disabled={!ready || busy}
        onClick={submit}
      >
        {busy ? "Saving…" : stage === "start" ? "Start Journey" : "End Journey"}
      </button>
      {!ready ? (
        <p className="text-[0.65rem] uppercase tracking-[0.12em] text-muted-foreground">
          Video, odometer photo and reading are required
        </p>
      ) : null}
    </div>
  );
}

export function TripPanel({
  booking,
  onUpdated,
}: {
  booking: BookingDto;
  onUpdated: (b: BookingDto) => void;
}) {
  if (booking.paymentStatus !== "paid") return null;

  const started = booking.startedAt;
  const ended = booking.endedAt;

  const totalMins =
    started && ended
      ? Math.max(0, Math.round((new Date(ended).getTime() - new Date(started).getTime()) / 60000))
      : null;
  const totalKms =
    ended && booking.endOdo !== null ? Math.max(0, booking.endOdo - (booking.startOdo ?? 0)) : null;

  return (
    <div className="space-y-3 rounded-xl border border-border p-4">
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        Trip
      </p>

      {!started ? (
        <StageForm stage="start" booking={booking} onSaved={onUpdated} />
      ) : (
        <>
          <p className="flex items-center gap-2 text-sm font-semibold">
            <CheckCircle2 size={15} strokeWidth={2} /> Started{" "}
            {format(new Date(started), "dd MMM, hh:mm a")} · {booking.startOdo ?? 0} kms
          </p>
          {!ended ? (
            <StageForm stage="end" booking={booking} onSaved={onUpdated} />
          ) : (
            <>
              <p className="flex items-center gap-2 text-sm font-semibold">
                <CheckCircle2 size={15} strokeWidth={2} /> Ended{" "}
                {format(new Date(ended), "dd MMM, hh:mm a")} · {booking.endOdo ?? 0} kms
              </p>
              <div className="mt-2 grid grid-cols-2 gap-3 border-t border-border pt-3 text-sm">
                <div>
                  <p className="text-[0.6rem] uppercase tracking-[0.14em] text-muted-foreground">
                    Total time
                  </p>
                  <p className="font-extrabold">
                    {Math.floor((totalMins ?? 0) / 60)}h {(totalMins ?? 0) % 60}m
                  </p>
                </div>
                <div>
                  <p className="text-[0.6rem] uppercase tracking-[0.14em] text-muted-foreground">
                    Total kms
                  </p>
                  <p className="font-extrabold">{totalKms ?? 0} kms</p>
                </div>
              </div>
            </>
          )}
        </>
      )}

      <TripEvidence booking={booking} />
    </div>
  );
}

/** Lets the customer re-watch what they uploaded at pickup and return. */
function TripEvidence({ booking }: { booking: BookingDto }) {
  const items = [
    { label: "Pickup video", file: booking.startVideo },
    { label: "Pickup odometer photo", file: booking.startOdoPhoto },
    { label: "Return video", file: booking.endVideo },
    { label: "Return odometer photo", file: booking.endOdoPhoto },
  ].filter((i) => Boolean(i.file));

  if (!items.length) return null;

  return (
    <div className="border-t border-border pt-3">
      <p className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        Your uploads
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {items.map((i) => (
          <a
            key={i.label}
            href={docSrc(i.file)}
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-border px-3 py-1.5 text-[0.7rem] font-semibold hover:bg-muted"
          >
            {i.label}
          </a>
        ))}
      </div>
    </div>
  );
}
