import { useEffect, useRef, useState } from "react";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCapture: (dataUrl: string) => void;
};

export function LiveCapture({ open, onOpenChange, onCapture }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fallbackRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setError(null);

    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: "user" }, audio: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      })
      .catch(() => {
        if (!cancelled) setError("Camera unavailable. Use your device camera to click a live photo.");
      });

    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [open]);

  const shoot = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 900 / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    onCapture(canvas.toDataURL("image/jpeg", 0.85));
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl font-extrabold tracking-tight">Click your live picture</DialogTitle>
        </DialogHeader>
        <p className="text-xs text-muted-foreground">
          Please stand in front of a plain white background, face the camera and click your photo.
        </p>

        <div className="overflow-hidden rounded-lg border border-border bg-muted">
          <video ref={videoRef} playsInline muted className="aspect-video w-full object-cover" />
        </div>

        {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}

        <input
          ref={fallbackRef}
          type="file"
          accept="image/*"
          capture="user"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
              onCapture(String(reader.result));
              onOpenChange(false);
            };
            reader.readAsDataURL(file);
          }}
        />

        <div className="flex gap-2">
          <Button type="button" className="btn-primary flex-1" onClick={shoot} disabled={!!error}>
            Capture
          </Button>
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={() => fallbackRef.current?.click()}
          >
            Use device camera
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
