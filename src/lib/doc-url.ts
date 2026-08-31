/** Client-safe helpers to turn a stored document reference into a viewable URL. */

export const DRIVE_POINTER = "drive:";

/** `drive:<id>` pointers are streamed lazily through /api/drive/<id>. */
export function docSrc(file?: string | null): string | undefined {
  if (!file) return undefined;
  if (file.startsWith(DRIVE_POINTER)) return `/api/drive/${encodeURIComponent(file.slice(DRIVE_POINTER.length))}`;
  return file;
}
