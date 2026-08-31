import { useState } from "react";

import { docSrc } from "@/lib/doc-url";

/** Lazy document thumbnail: falls back to a plain link when it is not an image. */
export function DocThumb({
  file,
  alt,
  className,
  onOpen,
}: {
  file?: string | null | undefined;
  alt: string;
  className?: string | undefined;
  onOpen?: ((src: string) => void) | undefined;
}) {
  const [broken, setBroken] = useState(false);
  const src = docSrc(file);
  if (!src) return <span className="text-xs text-muted-foreground">Not uploaded</span>;

  if (broken) {
    return (
      <a
        href={src}
        target="_blank"
        rel="noreferrer"
        className="inline-block rounded-md border border-border px-3 py-2 text-xs font-semibold"
      >
        Open file
      </a>
    );
  }

  const img = (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setBroken(true)}
      className={className ?? "h-14 w-20 rounded-md border border-border object-cover"}
    />
  );

  return onOpen ? (
    <button type="button" onClick={() => onOpen(src)}>
      {img}
    </button>
  ) : (
    <a href={src} target="_blank" rel="noreferrer">
      {img}
    </a>
  );
}
